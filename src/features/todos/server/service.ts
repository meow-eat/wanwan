import "server-only";

import { config } from "@/config";
import type { Db } from "@/db/client";
import { lockOwner } from "@/db/lock-owner";
import { scoped, type Tx } from "@/db/scope";
import type { PlainDate } from "@/domain/plain-date";
import { plainDateIn } from "@/domain/zoned-time";
import { insertSkip } from "@/features/plans/server/repository";
import { AppError } from "@/lib/errors";
import { isUuid } from "@/lib/uuid";

import type { CreateTodoInput, ReorderTodosInput, UpdateTodoInput } from "../schema";
import * as repo from "./repository";

/** Who is asking, and in which zone "today" is counted (the setting, never a value from the client). */
export interface TodoViewer {
  id: string;
  timezone: string;
}

type Row = NonNullable<Awaited<ReturnType<typeof repo.selectOne>>>;

/** `doneAt` becomes a plain yes or no: the time of ticking is not shown anywhere. */
export function toTodoView(row: Row) {
  const { id, date, title, detail, doneAt, carriedDays, planId, planTitle } = row;
  const plan = planId && planTitle !== null ? { id: planId, title: planTitle } : null;
  return { id, date, title, detail, done: doneAt !== null, carriedDays, plan };
}

export type TodoView = ReturnType<typeof toTodoView>;

/** Moves unfinished to-dos of earlier days to today, and says which day that is. */
export async function carryOver(tx: Tx, viewer: TodoViewer, now: Date) {
  const today = plainDateIn(now, viewer.timezone);
  await repo.carryOverTo(tx, viewer.id, today, now);
  return today;
}

/**
 * One day's to-dos, carrying unfinished ones to today in the same query. Opening Today is what
 * moves them, so this is a write on read (SPEC, Daily to-do); it does nothing the second time.
 */
export async function carryAndLoadDay(tx: Tx, viewer: TodoViewer, date: PlainDate, now: Date) {
  const today = plainDateIn(now, viewer.timezone);
  return (await repo.carryAndSelectDay(tx, viewer.id, date, today, now)).map(toTodoView);
}

/** The to-dos of one day. Asking for today carries the unfinished ones over first. */
export async function todosOfDay(tx: Tx, viewer: TodoViewer, date: PlainDate, now: Date) {
  if (date === plainDateIn(now, viewer.timezone)) return carryAndLoadDay(tx, viewer, date, now);
  return (await repo.selectDay(tx, viewer.id, date)).map(toTodoView);
}

/**
 * To-do counts per day for the calendar. Unfinished to-dos are carried over first, or the calendar
 * opened before Today would still count them on the day they were left.
 */
export async function todoCountsBetween(
  tx: Tx,
  viewer: TodoViewer,
  range: { from: PlainDate; to: PlainDate },
  now: Date,
) {
  await carryOver(tx, viewer, now);
  return repo.countByDay(tx, viewer.id, range.from, range.to);
}

export async function listTodos(db: Db, viewer: TodoViewer, date: PlainDate, now: Date) {
  return scoped(
    db,
    viewer.id,
    async (tx) => {
      return todosOfDay(tx, viewer, date, now);
    },
    now,
  );
}

/**
 * The limit counts to-dos on the day they are added to. Two requests adding the last place at once
 * must not both pass, so the person's row is locked first.
 */
async function assertRoomOn(tx: Tx, userId: string, date: PlainDate) {
  await lockOwner(tx, { userId });
  if ((await repo.countOnDay(tx, userId, date)) >= config.todo.maxPerDay) {
    throw new AppError("TODO_LIMIT");
  }
}

export async function createTodo(db: Db, viewer: TodoViewer, input: CreateTodoInput, now: Date) {
  return scoped(
    db,
    viewer.id,
    async (tx) => {
      await assertRoomOn(tx, viewer.id, input.date);
      const sort = await repo.nextSort(tx, viewer.id, input.date);
      return toTodoView(await repo.insertTodo(tx, viewer.id, { ...input, sort }));
    },
    now,
  );
}

/** A to-do that is not the viewer's is a 404, the same as one that does not exist. */
async function requireTodo(tx: Tx, userId: string, id: string) {
  const row = isUuid(id) ? await repo.selectOne(tx, userId, id) : undefined;
  if (!row) throw new AppError("NOT_FOUND");
  return row;
}

export async function getTodo(db: Db, viewer: TodoViewer, id: string, now: Date) {
  return scoped(db, viewer.id, async (tx) => toTodoView(await requireTodo(tx, viewer.id, id)), now);
}

/** Ticking keeps the time of the first tick, so ticking twice does not move it. */
function doneAtFor(current: Date | null, done: boolean | undefined, now: Date) {
  if (done === undefined) return {};
  return { doneAt: done ? (current ?? now) : null };
}

export async function updateTodo(
  db: Db,
  viewer: TodoViewer,
  id: string,
  input: UpdateTodoInput,
  now: Date,
) {
  return scoped(
    db,
    viewer.id,
    async (tx) => {
      const current = await requireTodo(tx, viewer.id, id);
      const moves = input.date !== undefined && input.date !== current.date;
      // On the new day it goes to the bottom of that day's list.
      if (moves) await assertRoomOn(tx, viewer.id, input.date!);
      const renames = input.title !== undefined && input.title !== current.title;
      const changes = {
        // A plan to-do edited by hand leaves the plan's control: Apply keeps it as it is.
        ...(current.planId && (renames || moves) ? { detached: true } : {}),
        ...(input.title === undefined ? {} : { title: input.title }),
        ...(moves
          ? {
              date: input.date!,
              sort: await repo.nextSort(tx, viewer.id, input.date!),
              // A day chosen on purpose is a fresh plan, so the "from N days ago" count starts again.
              carriedDays: 0,
            }
          : {}),
        ...doneAtFor(current.doneAt, input.done, now),
      };
      await repo.updateTodo(tx, viewer.id, id, changes, now);
      return toTodoView(await requireTodo(tx, viewer.id, id));
    },
    now,
  );
}

/**
 * Deleting a plan to-do is remembered, or the next Apply would make it again. One whose task is
 * gone needs no note: nothing would make it.
 */
async function rememberSkip(tx: Tx, todo: Row) {
  const { planId, planSource: source, planTaskId, planDate: date } = todo;
  if (!planId || !source || !date || (source === "task" && !planTaskId)) return;
  await insertSkip(tx, { planId, source, planTaskId, date });
}

export async function deleteTodo(db: Db, viewer: TodoViewer, id: string, now: Date) {
  return scoped(
    db,
    viewer.id,
    async (tx) => {
      const current = await requireTodo(tx, viewer.id, id);
      await rememberSkip(tx, current);
      await repo.deleteTodo(tx, viewer.id, id);
    },
    now,
  );
}

/**
 * Saves the order the person dragged to. The ids must be exactly the to-dos of that day: if
 * another device added or removed one meanwhile, the list on screen is out of date, so it is a
 * conflict and nothing is saved.
 */
export async function reorderTodos(
  db: Db,
  viewer: TodoViewer,
  input: ReorderTodosInput,
  now: Date,
) {
  return scoped(
    db,
    viewer.id,
    async (tx) => {
      const day = await repo.selectDay(tx, viewer.id, input.date);
      const known = new Set(day.map((row) => row.id));
      if (known.size !== input.ids.length || !input.ids.every((id) => known.has(id))) {
        throw new AppError("CONFLICT");
      }
      await repo.setOrder(tx, viewer.id, input.date, input.ids, now);
      return (await repo.selectDay(tx, viewer.id, input.date)).map(toTodoView);
    },
    now,
  );
}
