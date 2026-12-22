import "server-only";

import { config } from "@/config";
import type { Db } from "@/db/client";
import { lockOwner } from "@/db/lock-owner";
import { scoped, type Tx } from "@/db/scope";
import type { PlainDate } from "@/domain/plain-date";
import { overfullDay, type PlanChanges, summarizePlanChanges } from "@/domain/plan-apply";
import { plainDateIn } from "@/domain/zoned-time";
import { countByDay, nextSorts } from "@/features/todos/server/repository";
import { AppError } from "@/lib/errors";

import { type LoadedPlan, loadPlan } from "./load";
import * as repo from "./repository";
import type { PlanViewer } from "./service";
import { previewOf, toPlanDetail } from "./view";

/** The first and last day that gets a new to-do, or null when none does. */
function createdRange({ create }: PlanChanges) {
  const dates = create.map((c) => c.date).sort();
  return dates.length ? { from: dates[0]!, to: dates.at(-1)! } : null;
}

type Problem = { code: "PLAN_TODO_LIMIT"; total: number } | { code: "TODO_LIMIT"; date: PlainDate };

async function limitProblem(
  tx: Tx,
  userId: string,
  { existing, changes }: LoadedPlan,
): Promise<Problem | null> {
  const total = existing.length - changes.remove.length + changes.create.length;
  if (total > config.plan.maxTodos) return { code: "PLAN_TODO_LIMIT", total };
  const range = createdRange(changes);
  if (!range) return null;
  const counts = await countByDay(tx, userId, range.from, range.to);
  const byDate = new Map(counts.map((c) => [c.date, c.total]));
  const date = overfullDay(changes, existing, byDate, config.todo.maxPerDay);
  return date ? { code: "TODO_LIMIT", date } : null;
}

async function prepare(tx: Tx, viewer: PlanViewer, id: string, now: Date) {
  const today = plainDateIn(now, viewer.timezone);
  const loaded = await loadPlan(tx, viewer.id, id, today);
  if (loaded.plan.status === "archived") throw new AppError("PLAN_ARCHIVED");
  return { loaded, today, problem: await limitProblem(tx, viewer.id, loaded) };
}

/** Writes nothing. A plan over a limit still gets its numbers, with the reason Apply is off. */
export async function previewPlan(db: Db, viewer: PlanViewer, id: string, now: Date) {
  return scoped(
    db,
    viewer.id,
    async (tx) => {
      const { loaded, today, problem } = await prepare(tx, viewer, id, now);
      const { changes, existing, plan } = loaded;
      return {
        title: plan.title,
        ...summarizePlanChanges(changes),
        ...previewOf(changes, existing),
        keptByHand: toPlanDetail(loaded, today).editedByHand,
        problem,
      };
    },
    now,
  );
}

/** New to-dos go to the bottom of their day, in the order the plan lists them. */
async function withSorts(tx: Tx, userId: string, changes: PlanChanges) {
  const range = createdRange(changes);
  if (!range) return [];
  const next = new Map(
    (await nextSorts(tx, userId, range.from, range.to)).map((row) => [row.date, row.next]),
  );
  return changes.create.map((todo) => {
    const sort = next.get(todo.date) ?? 0;
    next.set(todo.date, sort + 1);
    return { ...todo, sort };
  });
}

/** All in one transaction: a failure leaves no half-applied plan. */
export async function applyPlan(db: Db, viewer: PlanViewer, id: string, now: Date) {
  return scoped(
    db,
    viewer.id,
    async (tx) => {
      // Two Applies at once would both see empty slots and fill them twice.
      await lockOwner(tx, { userId: viewer.id });
      const { loaded, problem } = await prepare(tx, viewer, id, now);
      if (problem) {
        throw new AppError(problem.code, "date" in problem ? { date: problem.date } : {});
      }
      const { changes } = loaded;
      await repo.deleteTodos(tx, viewer.id, changes.remove);
      await repo.updatePlanTodos(tx, viewer.id, changes.update, now);
      const rows = await withSorts(tx, viewer.id, changes);
      await repo.insertPlanTodos(tx, { userId: viewer.id, planId: id }, rows);
      return summarizePlanChanges(changes);
    },
    now,
  );
}
