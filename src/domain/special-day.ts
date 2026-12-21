import type { SpecialDayRepeat } from "./enums";
import {
  addPlainDays,
  daysInMonth,
  formatPlainDate,
  monthIndex,
  monthIndexParts,
  type PlainDate,
  plainDateParts,
} from "./plain-date";

export interface SpecialDayRule {
  date: PlainDate;
  repeat: SpecialDayRepeat;
}

/** A repeat on a day the month does not have (31st in April, 29 Feb in a common year) falls on the last day instead. */
function clampToMonth(year: number, month: number, day: number): PlainDate {
  return formatPlainDate(year, month, Math.min(day, daysInMonth(year, month)));
}

function monthlyDates(rule: SpecialDayRule, from: PlainDate, to: PlainDate): PlainDate[] {
  const { day } = plainDateParts(rule.date);
  const hits: PlainDate[] = [];
  for (let index = monthIndex(from); index <= monthIndex(to); index += 1) {
    const { year, month } = monthIndexParts(index);
    hits.push(clampToMonth(year, month, day));
  }
  return hits;
}

function yearlyDates(rule: SpecialDayRule, from: PlainDate, to: PlainDate): PlainDate[] {
  const { month, day } = plainDateParts(rule.date);
  const hits: PlainDate[] = [];
  for (let year = plainDateParts(from).year; year <= plainDateParts(to).year; year += 1) {
    hits.push(clampToMonth(year, month, day));
  }
  return hits;
}

/**
 * The days in `from`..`to` (both included) that a special day falls on. It never shows before
 * the day it was first set for.
 */
export function specialDayDates(rule: SpecialDayRule, from: PlainDate, to: PlainDate): PlainDate[] {
  const candidates =
    rule.repeat === "once"
      ? [rule.date]
      : rule.repeat === "monthly"
        ? monthlyDates(rule, from, to)
        : yearlyDates(rule, from, to);
  return candidates.filter((date) => date >= rule.date && date >= from && date <= to);
}

export function isSpecialDayOn(rule: SpecialDayRule, day: PlainDate): boolean {
  return specialDayDates(rule, day, day).length > 0;
}

/** A yearly day is never more than a year away; no need to look further. */
const LOOKAHEAD_DAYS = 366;

/** The first day on or after `today` that the special day falls on, or null for a `once` day that has passed. */
export function nextSpecialDayDate(rule: SpecialDayRule, today: PlainDate): PlainDate | null {
  return specialDayDates(rule, today, addPlainDays(today, LOOKAHEAD_DAYS))[0] ?? null;
}
