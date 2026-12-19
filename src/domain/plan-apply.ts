import { config } from "../config";
import type { PlanTaskMode } from "./enums";
import { addPlainDays, eachPlainDate, isoWeekday, type PlainDate } from "./plain-date";

export interface PlanRange {
  startDate: PlainDate;
  endDate: PlainDate;
}

export interface PlanTask {
  id: string;
  title: string;
  mode: PlanTaskMode;
  /** ISO weekdays, 1 = Monday to 7 = Sunday. Used when `mode` is `weekdays`. */
  weekdays: readonly number[] | null;
  /** Used when `mode` is `dates`. */
  dates: readonly PlainDate[] | null;
}

/** A to-do that already exists and came from this plan. */
export interface PlanTodo {
  id: string;
  planTaskId: string | null;
  date: PlainDate;
  title: string;
  done: boolean;
  detached: boolean;
}

export interface NewPlanTodo {
  planTaskId: string;
  date: PlainDate;
  title: string;
}

export interface PlanChanges {
  create: NewPlanTodo[];
  rename: { id: string; title: string }[];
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

const slotKey = (taskId: string, date: PlainDate) => `${taskId}|${date}`;

/** The plan rewrites to-dos from today on that are not ticked and not edited by hand. */
function isRewritable(todo: PlanTodo, today: PlainDate): boolean {
  return todo.date >= today && !todo.done && !todo.detached;
}

function wantedSlots(
  tasks: readonly PlanTask[],
  range: PlanRange,
  today: PlainDate,
): NewPlanTodo[] {
  return tasks.flatMap((task) =>
    taskDates(task, range)
      .filter((date) => date >= today)
      .map((date) => ({ planTaskId: task.id, date, title: task.title })),
  );
}

/**
 * What applying a plan would do. Pure: the preview shows these counts and writes nothing, and
 * Apply saves exactly this list in one transaction.
 *
 * - A slot (task + day) that already has any to-do is never filled again, so a ticked, past,
 *   hand-edited to-do is neither touched nor duplicated. Days before today are never changed.
 * - A rewritable to-do whose slot is no longer wanted is removed; one whose task was renamed is renamed.
 */
export function planChanges(input: {
  range: PlanRange;
  tasks: readonly PlanTask[];
  existing: readonly PlanTodo[];
  today: PlainDate;
}): PlanChanges {
  const wanted = wantedSlots(input.tasks, input.range, input.today);
  const wantedKeys = new Map(wanted.map((slot) => [slotKey(slot.planTaskId, slot.date), slot]));
  const taken = new Set(
    input.existing.flatMap((todo) =>
      todo.planTaskId ? [slotKey(todo.planTaskId, todo.date)] : [],
    ),
  );
  const rewritable = input.existing.filter((todo) => isRewritable(todo, input.today));

  const stale = (todo: PlanTodo) =>
    !todo.planTaskId || !wantedKeys.has(slotKey(todo.planTaskId, todo.date));
  const renamed = (todo: PlanTodo) => {
    const slot = todo.planTaskId ? wantedKeys.get(slotKey(todo.planTaskId, todo.date)) : undefined;
    return slot !== undefined && slot.title !== todo.title
      ? { id: todo.id, title: slot.title }
      : null;
  };

  return {
    create: wanted.filter((slot) => !taken.has(slotKey(slot.planTaskId, slot.date))),
    rename: rewritable.flatMap((todo) => renamed(todo) ?? []),
    remove: rewritable.filter(stale).map((todo) => todo.id),
  };
}

export function summarizePlanChanges(changes: PlanChanges): PlanSummary {
  return {
    create: changes.create.length,
    change: changes.rename.length,
    remove: changes.remove.length,
  };
}
