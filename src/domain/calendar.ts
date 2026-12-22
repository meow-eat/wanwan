import { occurrenceSpan } from "./event-days";
import {
  addPlainDays,
  daysInMonth,
  eachPlainDate,
  formatPlainDate,
  isoWeekday,
  monthIndex,
  monthIndexParts,
  type PlainDate,
  plainDateParts,
} from "./plain-date";
import type { Occurrence } from "./recurrence";

export const calendarViews = ["day", "week", "month"] as const;
export type CalendarView = (typeof calendarViews)[number];

export const WEEK_DAYS = 7;

export interface DayRange {
  from: PlainDate;
  to: PlainDate;
}

/** Monday to Sunday around `date`, as the design draws a week. */
export function weekOf(date: PlainDate): DayRange {
  const from = addPlainDays(date, 1 - isoWeekday(date));
  return { from, to: addPlainDays(from, WEEK_DAYS - 1) };
}

/** The days a view shows. A month shows whole weeks, so it includes days of its neighbours. */
export function viewRange(view: CalendarView, date: PlainDate): DayRange {
  if (view === "day") return { from: date, to: date };
  if (view === "week") return weekOf(date);
  const { year, month } = plainDateParts(date);
  const first = formatPlainDate(year, month, 1);
  const last = formatPlainDate(year, month, daysInMonth(year, month));
  return { from: weekOf(first).from, to: weekOf(last).to };
}

/** The day the previous or next arrow goes to. A month keeps the day, or takes its last one. */
export function shiftView(view: CalendarView, date: PlainDate, step: -1 | 1): PlainDate {
  if (view === "day") return addPlainDays(date, step);
  if (view === "week") return addPlainDays(date, step * WEEK_DAYS);
  const { year, month } = monthIndexParts(monthIndex(date) + step);
  const day = Math.min(plainDateParts(date).day, daysInMonth(year, month));
  return formatPlainDate(year, month, day);
}

const BAR_MIN_HOURS = 24;
const HOUR_MS = 60 * 60 * 1000;

/**
 * Whether an occurrence is drawn as one connected bar: it covers two days or more. A timed one
 * must also last a day, so a party that runs past midnight stays an ordinary event on both days.
 */
export function isBar(occurrence: Occurrence, viewerZone: string): boolean {
  const { first, last } = occurrenceSpan(occurrence, viewerZone);
  if (first === last) return false;
  if (occurrence.allDay) return true;
  return occurrence.endsAt.getTime() - occurrence.startsAt.getTime() >= BAR_MIN_HOURS * HOUR_MS;
}

export interface BarSegment<T> {
  item: T;
  /** Columns of the week, 0 to 6, both included. */
  start: number;
  end: number;
  /** Row under the day number; bars that share a day take different lanes. */
  lane: number;
  continuesBefore: boolean;
  continuesAfter: boolean;
}

/** Cuts the bars to one week and stacks them, earliest and longest first. */
export function layoutBars<T extends { first: PlainDate; last: PlainDate }>(
  bars: readonly T[],
  week: DayRange,
): BarSegment<T>[] {
  const days = eachPlainDate(week.from, week.to);
  const laneEnds: number[] = [];
  return bars
    .filter((bar) => bar.first <= week.to && bar.last >= week.from)
    .sort((a, b) => a.first.localeCompare(b.first) || b.last.localeCompare(a.last))
    .map((item) => {
      const start = item.first < week.from ? 0 : days.indexOf(item.first);
      const end = item.last > week.to ? days.length - 1 : days.indexOf(item.last);
      const free = laneEnds.findIndex((taken) => taken < start);
      const lane = free === -1 ? laneEnds.length : free;
      laneEnds[lane] = end;
      const continuesBefore = item.first < week.from;
      const continuesAfter = item.last > week.to;
      return { item, start, end, lane, continuesBefore, continuesAfter };
    });
}

export const sourceKinds = ["mine", "duo", "friends"] as const;
export type SourceKind = (typeof sourceKinds)[number];

export interface Dot<C extends string> {
  color: C;
  kind: SourceKind;
}

/**
 * The dots of one day: each colour once, own first, then the duo, then other groups. `events`
 * must be in time order; `sort` keeps that order inside a kind.
 */
export function dayDots<C extends string>(events: readonly Dot<C>[], max: number): C[] {
  const ordered = [...events].sort(
    (a, b) => sourceKinds.indexOf(a.kind) - sourceKinds.indexOf(b.kind),
  );
  return [...new Set(ordered.map((event) => event.color))].slice(0, max);
}
