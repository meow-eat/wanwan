import "server-only";

import {
  and,
  asc,
  desc,
  eq,
  gte,
  inArray,
  isNotNull,
  isNull,
  lt,
  notInArray,
  sql,
} from "drizzle-orm";

import { planDays, plans, planSkips, planTasks, todos } from "@/db/schema";
import type { Tx } from "@/db/scope";
import type { PlanStatus } from "@/domain/enums";
import type { PlainDate } from "@/domain/plain-date";
import type { NewPlanTodo, PlanChanges, PlanDayEntry, PlanSlot } from "@/domain/plan-apply";

import type { PlanTaskInput } from "../schema";

// Queries on `plans` and `todos` name the user as well as relying on row level security
// (decisions/005). The child tables are only reached with plan ids read that way.
const mine = (userId: string) => eq(plans.userId, userId);

type PlanValues = Partial<
  Pick<
    typeof plans.$inferInsert,
    "title" | "startDate" | "endDate" | "mode" | "dayWeekdays" | "status"
  >
>;

export async function selectPlan(tx: Tx, userId: string, id: string) {
  const [row] = await tx
    .select()
    .from(plans)
    .where(and(mine(userId), eq(plans.id, id)));
  return row;
}

/** Newest first; ids are time-ordered, so the last id of a page is the cursor. */
export function selectPlans(
  tx: Tx,
  userId: string,
  status: PlanStatus,
  page: { limit: number; before?: string },
) {
  return tx
    .select()
    .from(plans)
    .where(
      and(
        mine(userId),
        eq(plans.status, status),
        page.before ? lt(plans.id, page.before) : undefined,
      ),
    )
    .orderBy(desc(plans.id))
    .limit(page.limit);
}

export function countActive(tx: Tx, userId: string) {
  return tx.$count(plans, and(mine(userId), eq(plans.status, "active")));
}

export function countArchived(tx: Tx, userId: string) {
  return tx.$count(plans, and(mine(userId), eq(plans.status, "archived")));
}

export async function insertPlan(
  tx: Tx,
  userId: string,
  values: PlanValues & { title: string; startDate: PlainDate; endDate: PlainDate },
) {
  const [row] = await tx
    .insert(plans)
    .values({ userId, ...values })
    .returning({ id: plans.id });
  if (!row) throw new Error("Plan insert returned nothing");
  return row.id;
}

/** `current` guards against a stale save (db/optimistic.ts). */
export function updatePlan(
  tx: Tx,
  userId: string,
  id: string,
  values: PlanValues,
  guard: { current: ReturnType<typeof sql>; now: Date },
) {
  return tx
    .update(plans)
    .set({ ...values, updatedAt: guard.now })
    .where(and(mine(userId), eq(plans.id, id), guard.current))
    .returning({ id: plans.id });
}

export async function deletePlan(tx: Tx, userId: string, id: string) {
  await tx.delete(plans).where(and(mine(userId), eq(plans.id, id)));
}

export function selectTasks(tx: Tx, planIds: string[]) {
  return tx
    .select()
    .from(planTasks)
    .where(inArray(planTasks.planId, planIds))
    .orderBy(asc(planTasks.sort), asc(planTasks.id));
}

export function selectDays(tx: Tx, planIds: string[]) {
  // The column is named `detail` (SPEC, data model); the text is the to-do's title.
  return tx
    .select({ planId: planDays.planId, date: planDays.date, title: planDays.detail })
    .from(planDays)
    .where(inArray(planDays.planId, planIds))
    .orderBy(asc(planDays.date));
}

/** A day whose text was written anew is wanted again, even if its to-do was deleted before. */
export async function deleteDaySkips(tx: Tx, planId: string, dates: PlainDate[]) {
  if (dates.length === 0) return;
  await tx
    .delete(planSkips)
    .where(
      and(
        eq(planSkips.planId, planId),
        eq(planSkips.source, "day"),
        inArray(planSkips.date, dates),
      ),
    );
}

export function selectSkips(tx: Tx, planIds: string[]) {
  return tx.select().from(planSkips).where(inArray(planSkips.planId, planIds));
}

export function selectPlanTodos(tx: Tx, userId: string, planIds: string[]) {
  return tx
    .select()
    .from(todos)
    .where(
      and(eq(todos.userId, userId), inArray(todos.planId, planIds), isNotNull(todos.planSource)),
    )
    .orderBy(asc(todos.date), asc(todos.sort));
}

export async function insertSkip(tx: Tx, skip: PlanSlot & { planId: string }) {
  await tx.insert(planSkips).values(skip).onConflictDoNothing();
}

/** Makes the plan's tasks exactly `tasks`, in that order. The ids given must be the plan's own. */
export async function replaceTasks(tx: Tx, planId: string, tasks: PlanTaskInput[]) {
  const kept = tasks.flatMap((t) => (t.id ? [t.id] : []));
  await tx
    .delete(planTasks)
    .where(
      and(eq(planTasks.planId, planId), kept.length ? notInArray(planTasks.id, kept) : undefined),
    );
  if (tasks.length === 0) return;
  const excluded = (column: string) => sql.raw(`excluded.${column}`);
  await tx
    .insert(planTasks)
    .values(tasks.map((task, sort) => ({ ...task, planId, sort })))
    .onConflictDoUpdate({
      target: planTasks.id,
      set: {
        title: excluded("title"),
        detail: excluded("detail"),
        mode: excluded("mode"),
        weekdays: excluded("weekdays"),
        dates: excluded("dates"),
        sort: excluded("sort"),
      },
    });
}

export async function replaceDays(tx: Tx, planId: string, days: PlanDayEntry[]) {
  await tx.delete(planDays).where(eq(planDays.planId, planId));
  if (days.length === 0) return;
  await tx
    .insert(planDays)
    .values(days.map(({ date, title }) => ({ planId, date, detail: title })));
}

export async function insertPlanTodos(
  tx: Tx,
  owner: { userId: string; planId: string },
  rows: (NewPlanTodo & { sort: number })[],
) {
  if (rows.length === 0) return;
  await tx.insert(todos).values(
    rows.map(({ source, planTaskId, date, title, detail, sort }) => ({
      ...owner,
      planSource: source,
      planTaskId,
      planDate: date,
      date,
      title,
      detail,
      sort,
    })),
  );
}

/**
 * A to-do can be ticked or edited between Apply reading it and writing it (a tick takes no lock),
 * so both writes check again in the statement itself.
 */
const stillPlanControlled = () => [isNull(todos.doneAt), eq(todos.detached, false)];

/** One statement for all of them, not one per to-do. */
export async function updatePlanTodos(
  tx: Tx,
  userId: string,
  updates: PlanChanges["update"],
  now: Date,
) {
  if (updates.length === 0) return;
  const pick = (value: (u: PlanChanges["update"][number]) => string | null) =>
    sql`case ${todos.id} ${sql.join(
      updates.map((u) => sql`when ${u.id}::uuid then ${value(u)}::text`),
      sql` `,
    )} end`;
  await tx
    .update(todos)
    .set({ title: pick((u) => u.title), detail: pick((u) => u.detail), updatedAt: now })
    .where(
      and(
        eq(todos.userId, userId),
        inArray(
          todos.id,
          updates.map((u) => u.id),
        ),
        ...stillPlanControlled(),
      ),
    );
}

export async function deleteTodos(tx: Tx, userId: string, ids: string[]) {
  if (ids.length === 0) return;
  await tx
    .delete(todos)
    .where(and(eq(todos.userId, userId), inArray(todos.id, ids), ...stillPlanControlled()));
}

/** The unticked to-dos still ahead. A carried-over one belongs to an earlier day, so it stays. */
export async function deleteUpcoming(tx: Tx, userId: string, planId: string, today: PlainDate) {
  await tx
    .delete(todos)
    .where(
      and(
        eq(todos.userId, userId),
        eq(todos.planId, planId),
        isNull(todos.doneAt),
        gte(todos.date, today),
        eq(todos.carriedDays, 0),
      ),
    );
}

export function progressByPlan(tx: Tx, userId: string, planIds: string[]) {
  return tx
    .select({
      planId: todos.planId,
      total: sql<number>`count(*)`.mapWith(Number),
      done: sql<number>`count(${todos.doneAt})`.mapWith(Number),
    })
    .from(todos)
    .where(and(eq(todos.userId, userId), inArray(todos.planId, planIds)))
    .groupBy(todos.planId);
}
