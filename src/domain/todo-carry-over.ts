import { daysBetween, type PlainDate } from "./plain-date";

export interface CarryTodo {
  id: string;
  date: PlainDate;
  doneAt: Date | null;
  carriedDays: number;
}

export interface CarryUpdate {
  id: string;
  date: PlainDate;
  carriedDays: number;
}

/**
 * Unfinished to-dos from an earlier day move to today when Today opens. `carriedDays` is the
 * total days late counted from the day the to-do was first planned, so it stays right after a
 * second move and does not change if Today is opened again the same day. Order is untouched:
 * the caller keeps each to-do's `sort`.
 */
export function carryOverUpdates(todos: readonly CarryTodo[], today: PlainDate): CarryUpdate[] {
  return todos
    .filter((todo) => todo.doneAt === null && todo.date < today)
    .map((todo) => ({
      id: todo.id,
      date: today,
      carriedDays: todo.carriedDays + daysBetween(todo.date, today),
    }));
}
