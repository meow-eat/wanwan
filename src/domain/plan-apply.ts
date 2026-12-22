import { config } from "../config";
import type { PlanSource, PlanTaskMode } from "./enums";
import { addPlainDays, eachPlainDate, isoWeekday, type PlainDate } from "./plain-date";

export interface PlanRange {
  startDate: PlainDate;
  endDate: PlainDate;
}

export interface PlanTask {
  id: string;
  title: string;
  detail: string | null;
  mode: PlanTaskMode;
  /** ISO weekdays, 1 = Monday to 7 = Sunday. Used when `mode` is `weekdays`. */
  weekdays: readonly number[] | null;
  /** Used when `mode` is `dates`. */
  dates: readonly PlainDate[] | null;
}

/** The text written for one day of a day-by-day plan. It becomes a to-do of that name. */
export interface PlanDayEntry {
  date: PlainDate;
  title: string;
}

/**
 * The place a plan fills once: one task (or the day's own text) on one day. It stays filled when
 * the to-do is moved, so it is not the day the to-do is on now.
 */
export interface PlanSlot {
  source: PlanSource;
  planTaskId: string | null;
  date: PlainDate;
}

/** A to-do that already exists and came from this plan. */
export interface PlanTodo {
  id: string;
  source: PlanSource;
  /** Null for a day's text, and for a task that has since been deleted. */
  planTaskId: string | null;
  /** The day of the slot it was made for. */
  planDate: PlainDate;
  date: PlainDate;
  title: string;
  detail: string | null;
  done: boolean;
  detached: boolean;
  /** Moved to a later day because it was not ticked in time. */
  carried: boolean;
}

export interface NewPlanTodo extends PlanSlot {
  title: string;
  detail: string | null;
}

export interface PlanChanges {
  create: NewPlanTodo[];
  update: { id: string; title: string; detail: string | null }[];
  remove: string[];
}

export interface PlanSummary {
  create: number;
  change: number;
  remove: number;
}

/** The days a task is due, inside the plan's range. A day outside the range is ignored. */
export function taskDates(task: PlanTask, range: PlanRange): PlainDate[] {
  // Clamped, not trusted: a plan longer than the limit must not make the server build a huge list.
  const lastAllowed = addPlainDays(range.startDate, config.plan.maxDays - 1);
  const days = eachPlainDate(
    range.startDate,
    range.endDate < lastAllowed ? range.endDate : lastAllowed,
  );
  if (task.mode === "daily") return days;
  if (task.mode === "weekdays") {
    const wanted = new Set(task.weekdays ?? []);
    return days.filter((day) => wanted.has(isoWeekday(day)));
  }
  const listed = new Set(task.dates ?? []);
  return days.filter((day) => listed.has(day));
}

const slotKey = ({ source, planTaskId, date }: PlanSlot) => `${source}|${planTaskId ?? ""}|${date}`;

const slotOfTodo = ({ source, planTaskId, planDate }: PlanTodo) =>
  slotKey({ source, planTaskId, date: planDate });

/**
 * The plan rewrites to-dos from today on that are not ticked and not edited by hand. A carried-over
 * one is on today but belongs to an earlier day, so it is left as it is.
 */
function isRewritable(todo: PlanTodo, today: PlainDate): boolean {
  return todo.date >= today && !todo.done && !todo.detached && !todo.carried;
}

export interface PlanInput {
  range: PlanRange;
  tasks: readonly PlanTask[];
  /** Empty unless the plan is day by day. */
  days?: readonly PlanDayEntry[];
  /** The weekdays a day-by-day plan uses; text on any other day is kept but makes no to-do. */
  dayWeekdays?: readonly number[];
  existing: readonly PlanTodo[];
  /** Slots whose to-do the person deleted. */
  skips?: readonly PlanSlot[];
  today: PlainDate;
}

/** The days a day-by-day plan asks text for. */
export function planDayDates(range: PlanRange, dayWeekdays: readonly number[]): PlainDate[] {
  const everyDay = { id: "", title: "", detail: null, dates: null };
  return taskDates({ ...everyDay, mode: "weekdays", weekdays: dayWeekdays }, range);
}

function wantedSlots(input: PlanInput): NewPlanTodo[] {
  const fromTasks = input.tasks.flatMap((task) =>
    taskDates(task, input.range).map((date): NewPlanTodo => ({
      source: "task",
      planTaskId: task.id,
      date,
      title: task.title,
      detail: task.detail,
    })),
  );
  const picked = new Set(planDayDates(input.range, input.dayWeekdays ?? []));
  const fromDays = (input.days ?? [])
    .filter((day) => picked.has(day.date))
    .map(({ date, title }): NewPlanTodo => ({
      source: "day",
      planTaskId: null,
      date,
      title,
      detail: null,
    }));
  return [...fromDays, ...fromTasks].filter((slot) => slot.date >= input.today);
}

/**
 * What applying a plan would do. Pure: the preview shows these counts and writes nothing, and
 * Apply saves exactly this list in one transaction.
 *
 * - A slot that already has a to-do, or whose to-do was deleted, is never filled again. Days
 *   before today are never changed.
 * - A rewritable to-do whose slot is no longer wanted is removed; one whose text changed is updated.
 */
export function planChanges(input: PlanInput): PlanChanges {
  const wanted = wantedSlots(input);
  const wantedByKey = new Map(wanted.map((slot) => [slotKey(slot), slot]));
  const taken = new Set([...input.existing.map(slotOfTodo), ...(input.skips ?? []).map(slotKey)]);
  const rewritable = input.existing.filter((todo) => isRewritable(todo, input.today));

  return {
    create: wanted.filter((slot) => !taken.has(slotKey(slot))),
    update: rewritable.flatMap((todo) => {
      const slot = wantedByKey.get(slotOfTodo(todo));
      if (!slot || (slot.title === todo.title && slot.detail === todo.detail)) return [];
      return [{ id: todo.id, title: slot.title, detail: slot.detail }];
    }),
    remove: rewritable.filter((todo) => !wantedByKey.has(slotOfTodo(todo))).map((todo) => todo.id),
  };
}

/** The first day the changes would leave with more to-dos than a day can have, or null. */
export function overfullDay(
  changes: PlanChanges,
  existing: readonly PlanTodo[],
  countByDate: ReadonlyMap<PlainDate, number>,
  maxPerDay: number,
): PlainDate | null {
  const removed = new Set(changes.remove);
  const after = new Map(countByDate);
  const add = (date: PlainDate, n: number) => after.set(date, (after.get(date) ?? 0) + n);
  for (const todo of existing) if (removed.has(todo.id)) add(todo.date, -1);
  for (const { date } of changes.create) add(date, 1);
  const full = changes.create.map((c) => c.date).filter((date) => after.get(date)! > maxPerDay);
  return full.sort()[0] ?? null;
}

export function summarizePlanChanges(changes: PlanChanges): PlanSummary {
  return {
    create: changes.create.length,
    change: changes.update.length,
    remove: changes.remove.length,
  };
}
