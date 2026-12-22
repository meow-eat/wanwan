import "server-only";

import { config } from "@/config";
import type { Db } from "@/db/client";
import { lockOwner } from "@/db/lock-owner";
import { assertUpdated, isCurrent } from "@/db/optimistic";
import { plans } from "@/db/schema";
import { scoped, type Tx } from "@/db/scope";
import { daysBetween, type PlainDate } from "@/domain/plain-date";
import type { PlanDayEntry } from "@/domain/plan-apply";
import { rewrittenDates } from "@/domain/plan-fill";
import { plainDateIn } from "@/domain/zoned-time";
import { AppError } from "@/lib/errors";

import type { CreatePlanInput, ListPlansInput, PlanTaskInput, UpdatePlanInput } from "../schema";
import { loadPlan, loadPlans, type PlanRow, requirePlan } from "./load";
import * as repo from "./repository";
import { toPlanDetail, toPlanSummary } from "./view";

/** Who is asking, and in which zone "today" is counted (the setting, never a value from the client). */
export interface PlanViewer {
  id: string;
  timezone: string;
}

function assertRange(startDate: PlainDate, endDate: PlainDate) {
  const length = daysBetween(startDate, endDate) + 1;
  if (length < 1) throw new AppError("VALIDATION", { fields: { endDate: "planEndBeforeStart" } });
  if (length > config.plan.maxDays) {
    throw new AppError("VALIDATION", { fields: { endDate: "planTooLong" } });
  }
}

/** A task id from elsewhere would let one plan take over another's task. */
async function assertOwnTasks(tx: Tx, planId: string | null, tasks: PlanTaskInput[]) {
  const given = tasks.flatMap((t) => (t.id ? [t.id] : []));
  if (given.length === 0) return;
  const own = new Set(planId ? (await repo.selectTasks(tx, [planId])).map((t) => t.id) : []);
  if (!given.every((id) => own.has(id))) {
    throw new AppError("VALIDATION", { fields: { tasks: "invalid" } });
  }
}

export async function listPlans(db: Db, viewer: PlanViewer, input: ListPlansInput, now: Date) {
  const today = plainDateIn(now, viewer.timezone);
  // Active plans are capped, so they come in one page; the archive grows for ever.
  const limit =
    input.status === "active" ? config.plan.maxActive : config.plan.archivedPageSize + 1;
  return scoped(
    db,
    viewer.id,
    async (tx) => {
      const rows = await repo.selectPlans(tx, viewer.id, input.status, {
        limit,
        before: input.cursor,
      });
      const page = input.status === "active" ? rows : rows.slice(0, config.plan.archivedPageSize);
      const loaded = await loadPlans(tx, viewer.id, page, today);
      const nextCursor = rows.length > page.length ? page.at(-1)!.id : null;
      return { plans: loaded.map(toPlanSummary), nextCursor };
    },
    now,
  );
}

async function detailOf(tx: Tx, viewer: PlanViewer, id: string, now: Date) {
  const today = plainDateIn(now, viewer.timezone);
  return toPlanDetail(await loadPlan(tx, viewer.id, id, today), today);
}

export async function getPlan(db: Db, viewer: PlanViewer, id: string, now: Date) {
  return scoped(db, viewer.id, async (tx) => detailOf(tx, viewer, id, now), now);
}

export async function countArchived(db: Db, viewer: PlanViewer, now: Date) {
  return scoped(db, viewer.id, async (tx) => repo.countArchived(tx, viewer.id), now);
}

export async function createPlan(db: Db, viewer: PlanViewer, input: CreatePlanInput, now: Date) {
  const { tasks, days, ...values } = input;
  assertRange(values.startDate, values.endDate);
  return scoped(
    db,
    viewer.id,
    async (tx) => {
      await lockOwner(tx, { userId: viewer.id });
      if ((await repo.countActive(tx, viewer.id)) >= config.plan.maxActive) {
        throw new AppError("PLAN_LIMIT");
      }
      await assertOwnTasks(tx, null, tasks);
      const id = await repo.insertPlan(tx, viewer.id, values);
      await repo.replaceTasks(tx, id, tasks);
      await repo.replaceDays(tx, id, days);
      return detailOf(tx, viewer, id, now);
    },
    now,
  );
}

/** Archiving is for a finished plan, and an archived one does not change. */
function assertEditable(plan: PlanRow, input: UpdatePlanInput, today: PlainDate) {
  if (plan.status === "archived") throw new AppError("PLAN_ARCHIVED");
  const endDate = input.endDate ?? plan.endDate;
  assertRange(input.startDate ?? plan.startDate, endDate);
  if (input.status === "archived" && endDate >= today) throw new AppError("PLAN_NOT_FINISHED");
}

async function saveDays(tx: Tx, planId: string, days: PlanDayEntry[]) {
  const before = await repo.selectDays(tx, [planId]);
  await repo.deleteDaySkips(tx, planId, rewrittenDates(before, days));
  await repo.replaceDays(tx, planId, days);
}

/** Saves the plan only. To-dos change when it is applied. */
export async function updatePlan(
  db: Db,
  viewer: PlanViewer,
  id: string,
  input: UpdatePlanInput,
  now: Date,
) {
  const { tasks, days, updatedAt, ...values } = input;
  return scoped(
    db,
    viewer.id,
    async (tx) => {
      await lockOwner(tx, { userId: viewer.id });
      const plan = await requirePlan(tx, viewer.id, id);
      assertEditable(plan, input, plainDateIn(now, viewer.timezone));
      const current = isCurrent(plans.updatedAt, new Date(updatedAt));
      assertUpdated(await repo.updatePlan(tx, viewer.id, id, values, { current, now }));
      if (tasks) {
        await assertOwnTasks(tx, id, tasks);
        await repo.replaceTasks(tx, id, tasks);
      }
      if (days) await saveDays(tx, id, days);
      return detailOf(tx, viewer, id, now);
    },
    now,
  );
}

/** Ticked and earlier to-dos always stay, as normal to-dos; upcoming ones only if asked. */
export async function deletePlan(
  db: Db,
  viewer: PlanViewer,
  id: string,
  keepTodos: boolean,
  now: Date,
) {
  return scoped(
    db,
    viewer.id,
    async (tx) => {
      await lockOwner(tx, { userId: viewer.id });
      await requirePlan(tx, viewer.id, id);
      const today = plainDateIn(now, viewer.timezone);
      if (!keepTodos) await repo.deleteUpcoming(tx, viewer.id, id, today);
      await repo.deletePlan(tx, viewer.id, id);
    },
    now,
  );
}
