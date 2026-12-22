import { isoWeekday, type PlainDate } from "./plain-date";
import type { PlanDayEntry } from "./plan-apply";

/** Helpers that write the days of a day-by-day plan for the person: Paste a list and Split a range. */

export interface FillResult {
  entries: PlanDayEntry[];
  /** Days that got no text. */
  emptyDays: number;
  /** Lines or chapters that did not fit in the days. */
  leftOver: number;
}

/** The lines of a pasted list that count: blank ones are dropped. */
export const pastedLines = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

/**
 * The day texts to save. Text outside the range is kept in case the dates move back, but only while
 * there is room: the days inside the range always fit.
 */
export function daysToSave(
  days: readonly PlanDayEntry[],
  range: { startDate: PlainDate; endDate: PlainDate },
  max: number,
): PlanDayEntry[] {
  const outside = (day: PlanDayEntry) => day.date < range.startDate || day.date > range.endDate;
  return [...days].sort((a, b) => Number(outside(a)) - Number(outside(b))).slice(0, max);
}

/** The days of `after` whose text is new or different. */
export function rewrittenDates(
  before: readonly PlanDayEntry[],
  after: readonly PlanDayEntry[],
): PlainDate[] {
  const old = new Map(before.map((day) => [day.date, day.title]));
  return after.filter((day) => old.get(day.date) !== day.title).map((day) => day.date);
}

/** One line for each day, in order. */
export function pasteList(text: string, days: readonly PlainDate[]): FillResult {
  const lines = pastedLines(text);
  const entries = days.slice(0, lines.length).map((date, i) => ({ date, title: lines[i]! }));
  return {
    entries,
    emptyDays: days.length - entries.length,
    leftOver: lines.length - entries.length,
  };
}

/** `even` spreads over all the days; a number is how many go on one day. */
export type PerDay = "even" | number;

export interface SplitInput {
  what: string;
  /** A number with the same word before it in both, such as "Ch. 1" and "Ch. 12". */
  from: string;
  to: string;
  perDay: PerDay;
  skipWeekends: boolean;
}

const NUMBERED = /^(.*?)(\d{1,6})$/;
const SATURDAY = 6;

/** Null when `from` and `to` are not the same word with a rising number. */
export function splitBounds(from: string, to: string) {
  const [a, b] = [NUMBERED.exec(from.trim()), NUMBERED.exec(to.trim())];
  if (!a || !b) return null;
  const [label, first, last] = [a[1]!.trim(), Number(a[2]), Number(b[2])];
  return b[1]!.trim() === label && last >= first ? { label, first, last } : null;
}

/** How many numbers each used day gets, in order. */
function shares(total: number, dayCount: number, perDay: PerDay): number[] {
  if (perDay !== "even") {
    const used = Math.min(dayCount, Math.ceil(total / perDay));
    return Array.from({ length: used }, (_, i) => Math.min(perDay, total - i * perDay));
  }
  const used = Math.min(dayCount, total);
  return Array.from(
    { length: used },
    (_, i) => Math.floor(total / used) + (i < total % used ? 1 : 0),
  );
}

export function splitRange(input: SplitInput, days: readonly PlainDate[]): FillResult | null {
  const bounds = splitBounds(input.from, input.to);
  if (!bounds) return null;
  const usable = input.skipWeekends ? days.filter((day) => isoWeekday(day) < SATURDAY) : days;
  const total = bounds.last - bounds.first + 1;
  // Mid-sentence, "Ch." reads as "ch.".
  const label = bounds.label.charAt(0).toLowerCase() + bounds.label.slice(1);

  let next = bounds.first;
  const entries = shares(total, usable.length, input.perDay).map((count, i) => {
    const end = next + count - 1;
    const numbers = count === 1 ? String(next) : `${next}–${end}`;
    next = end + 1;
    return {
      date: usable[i]!,
      title: [input.what.trim(), label, numbers].filter(Boolean).join(" "),
    };
  });
  return {
    entries,
    emptyDays: days.length - entries.length,
    leftOver: bounds.last - next + 1,
  };
}
