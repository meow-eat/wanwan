import "server-only";

import {
  and,
  asc,
  between,
  eq,
  getTableColumns,
  gte,
  inArray,
  isNotNull,
  isNull,
  lt,
  or,
  sql,
} from "drizzle-orm";

import { plans, todos } from "@/db/schema";
import type { Tx } from "@/db/scope";
import type { PlainDate } from "@/domain/plain-date";

/** What a screen needs. The owner column is never sent: a to-do is always the viewer's own. */
const columns = {
  id: todos.id,
  date: todos.date,
  title: todos.title,
  doneAt: todos.doneAt,
  sort: todos.sort,
  carriedDays: todos.carriedDays,
  detail: todos.detail,
  planId: todos.planId,
  planTaskId: todos.planTaskId,
  planDate: todos.planDate,
  planSource: todos.planSource,
};

/** With the plan's name for the badge, joined so Today needs no extra query. */
const selectWithPlan = (tx: Tx) =>
  tx
    .select({ ...columns, planTitle: plans.title })
    .from(todos)
    .leftJoin(plans, eq(plans.id, todos.planId));

// Every query names the user as well as relying on row level security, so a missing policy
// cannot show someone else's to-do (decisions/005).
const mine = (userId: string) => eq(todos.userId, userId);

/** A to-do that was left unfinished on an earlier day. */
const leftBehind = (today: PlainDate) => and(isNull(todos.doneAt), lt(todos.date, today));

/** The days a to-do moves when it is carried to `today`, added to what it already carried. */
const carriedTo = (today: PlainDate) =>
  sql<number>`${todos.carriedDays} + (${today}::date - ${todos.date})`;

/**
 * Moves every unfinished to-do from an earlier day to `today` in one statement. `carried_days`
 * counts from the day it was first planned, so opening Today twice changes nothing. The same rule
 * is `carryOverUpdates` in `src/domain`; a test keeps the two equal.
 */
const carryUpdate = (tx: Tx, userId: string, today: PlainDate, now: Date) =>
  tx
    .update(todos)
    .set({ date: today, carriedDays: carriedTo(today), updatedAt: now })
    .where(and(mine(userId), leftBehind(today)));

export async function carryOverTo(tx: Tx, userId: string, today: PlainDate, now: Date) {
  await carryUpdate(tx, userId, today, now);
}

const dayOrder = [asc(todos.sort), asc(todos.createdAt), asc(todos.id)];

export function selectDay(tx: Tx, userId: string, date: PlainDate) {
  return selectWithPlan(tx)
    .where(and(mine(userId), eq(todos.date, date)))
    .orderBy(...dayOrder);
}

/**
 * `carryOverTo` and `selectDay` in one statement, for the query budget of Today (decisions/016).
 * The SELECT cannot see what the UPDATE beside it changed, so it works out the carried values
 * itself. That also holds when another request moves the same rows first.
 */
export function carryAndSelectDay(
  tx: Tx,
  userId: string,
  day: PlainDate,
  today: PlainDate,
  now: Date,
) {
  const moved = tx
    .$with("moved")
    .as(carryUpdate(tx, userId, today, now).returning(getTableColumns(todos)));
  const late = leftBehind(today);
  const onDay =
    day === today
      ? or(eq(todos.date, today), late)
      : and(eq(todos.date, day), or(isNotNull(todos.doneAt), gte(todos.date, today)));
  return tx
    .with(moved)
    .select({
      ...columns,
      date: sql`case when ${late} then ${today}::date else ${todos.date} end`.mapWith(todos.date),
      carriedDays:
        sql`case when ${late} then ${carriedTo(today)} else ${todos.carriedDays} end`.mapWith(
          todos.carriedDays,
        ),
      planTitle: plans.title,
    })
    .from(todos)
    .leftJoin(plans, eq(plans.id, todos.planId))
    .where(and(mine(userId), onDay))
    .orderBy(...dayOrder);
}

export async function selectOne(tx: Tx, userId: string, id: string) {
  const [row] = await selectWithPlan(tx).where(and(mine(userId), eq(todos.id, id)));
  return row;
}

export function countOnDay(tx: Tx, userId: string, date: PlainDate) {
  return tx.$count(todos, and(mine(userId), eq(todos.date, date)));
}

/** How many to-dos each day of the range has, and how many are ticked. Days with none are left out. */
export function countByDay(tx: Tx, userId: string, from: PlainDate, to: PlainDate) {
  return tx
    .select({
      date: todos.date,
      total: sql<number>`count(*)`.mapWith(Number),
      done: sql<number>`count(${todos.doneAt})`.mapWith(Number),
    })
    .from(todos)
    .where(and(mine(userId), between(todos.date, from, to)))
    .groupBy(todos.date);
}

/** One past the last place of the day, so a new to-do goes to the bottom. */
export async function nextSort(tx: Tx, userId: string, date: PlainDate) {
  const [row] = await tx
    .select({ next: sql<number>`coalesce(max(${todos.sort}) + 1, 0)`.mapWith(Number) })
    .from(todos)
    .where(and(mine(userId), eq(todos.date, date)));
  return row?.next ?? 0;
}

export async function insertTodo(
  tx: Tx,
  userId: string,
  values: { title: string; date: PlainDate; sort: number },
) {
  const [row] = await tx
    .insert(todos)
    .values({ userId, ...values })
    .returning(columns);
  if (!row) throw new Error("To-do insert returned nothing");
  return { ...row, planTitle: null };
}

export async function updateTodo(
  tx: Tx,
  userId: string,
  id: string,
  changes: {
    title?: string;
    date?: PlainDate;
    sort?: number;
    carriedDays?: number;
    doneAt?: Date | null;
    detached?: boolean;
  },
  now: Date,
) {
  await tx
    .update(todos)
    .set({ ...changes, updatedAt: now })
    .where(and(mine(userId), eq(todos.id, id)));
}

export async function deleteTodo(tx: Tx, userId: string, id: string) {
  const rows = await tx
    .delete(todos)
    .where(and(mine(userId), eq(todos.id, id)))
    .returning({ id: todos.id });
  return rows.length > 0;
}

/** Gives each id its place in the list with one statement, not one per to-do. */
export async function setOrder(
  tx: Tx,
  userId: string,
  date: PlainDate,
  ids: readonly string[],
  now: Date,
) {
  if (ids.length === 0) return;
  const place = sql.join(
    ids.map((id, index) => sql`when ${id}::uuid then ${index}::int`),
    sql` `,
  );
  await tx
    .update(todos)
    .set({ sort: sql`case ${todos.id} ${place} end`, updatedAt: now })
    .where(and(mine(userId), eq(todos.date, date), inArray(todos.id, [...ids])));
}

/** `nextSort` for every day of a range that has to-dos, in one query. */
export function nextSorts(tx: Tx, userId: string, from: PlainDate, to: PlainDate) {
  return tx
    .select({ date: todos.date, next: sql<number>`max(${todos.sort}) + 1`.mapWith(Number) })
    .from(todos)
    .where(and(mine(userId), between(todos.date, from, to)))
    .groupBy(todos.date);
}
