// Expands one repeat rule into occurrences when read (docs/decisions/012-recurrence.md).
import { RRuleTemporal } from "rrule-temporal";

import { DAY_MS } from "./days";
import type { RepeatFrequency } from "./enums";
import { addPlainDays, daysBetween, type PlainDate } from "./plain-date";
import { plainDateIn, startOfDayIn, wallClockStamp } from "./zoned-time";

export type RepeatEnd =
  { kind: "never" } | { kind: "until"; date: PlainDate } | { kind: "count"; count: number };

export interface Repeat {
  frequency: RepeatFrequency;
  /** 1 is every day/week/month/year; 2 is every other one. */
  interval: number;
  end: RepeatEnd;
}

export type EventTime =
  | { allDay: true; startDate: PlainDate; endDate: PlainDate }
  | { allDay: false; startsAt: Date; endsAt: Date; tz: string };

export type Occurrence =
  | { allDay: true; startDate: PlainDate; endDate: PlainDate }
  | { allDay: false; startsAt: Date; endsAt: Date };

/** Days to look at, in the viewer's zone, both ends included. */
export interface DayWindow {
  from: PlainDate;
  to: PlainDate;
  timeZone: string;
}

/** A rule with no end could otherwise return a daily event for every day of a very long window. */
const MAX_OCCURRENCES = 1000;
/**
 * The library expands every hit before we can count, so the cap above does not save work. This
 * limits the window instead (a calendar view is at most 42 days), and the rest is cut off.
 */
const MAX_WINDOW_DAYS = 400;
/**
 * The library walks from the first occurrence to the window, and stops with an error after its
 * default of 10,000 steps (a daily rule reaches that in 27 years). This allows a daily rule about
 * 140 years of reach, and is still a bounded cost; the caller must also keep windows near today.
 */
const MAX_RULE_STEPS = 50_000;

const RRULE_FREQUENCY: Record<RepeatFrequency, string> = {
  daily: "DAILY",
  weekly: "WEEKLY",
  monthly: "MONTHLY",
  yearly: "YEARLY",
};

/** The text kept in `events.rrule`. An end date is not in it: `events.rrule_until` holds that. */
export function buildRrule(repeat: Repeat): string {
  const parts = [`FREQ=${RRULE_FREQUENCY[repeat.frequency]}`];
  if (repeat.interval > 1) parts.push(`INTERVAL=${repeat.interval}`);
  if (repeat.end.kind === "count") parts.push(`COUNT=${repeat.end.count}`);
  return parts.join(";");
}

/** The reverse of `buildRrule`; null for text this app did not write. */
export function parseRrule(
  text: string,
): { frequency: RepeatFrequency; interval: number; count: number | null } | null {
  const match = /^FREQ=(DAILY|WEEKLY|MONTHLY|YEARLY)(?:;INTERVAL=(\d+))?(?:;COUNT=(\d+))?$/.exec(
    text,
  );
  if (!match) return null;
  const frequency = (Object.keys(RRULE_FREQUENCY) as RepeatFrequency[]).find(
    (key) => RRULE_FREQUENCY[key] === match[1],
  );
  if (!frequency) return null;
  return {
    frequency,
    interval: match[2] ? Number(match[2]) : 1,
    count: match[3] ? Number(match[3]) : null,
  };
}

function durationMs(time: Extract<EventTime, { allDay: false }>): number {
  return time.endsAt.getTime() - time.startsAt.getTime();
}

function windowInstants(window: DayWindow): { from: Date; to: Date } {
  return {
    from: startOfDayIn(window.from, window.timeZone),
    to: startOfDayIn(addPlainDays(window.to, 1), window.timeZone),
  };
}

function overlapsDays(first: PlainDate, last: PlainDate, window: DayWindow): boolean {
  return first <= window.to && last >= window.from;
}

function timedStarts(
  time: Extract<EventTime, { allDay: false }>,
  repeat: Repeat | null,
  span: { from: Date; to: Date },
): Date[] {
  if (!repeat) return [time.startsAt];
  const rule = new RRuleTemporal({
    rruleString: `DTSTART;TZID=${time.tz}:${wallClockStamp(time.startsAt, time.tz)}\nRRULE:${buildRrule(repeat)}`,
    maxIterations: MAX_RULE_STEPS,
  });
  // An occurrence that began before the window can still run into it, so look back one duration.
  const after = new Date(span.from.getTime() - durationMs(time));
  return rule.between(after, span.to, true).map((hit) => new Date(hit.epochMilliseconds));
}

function expandTimed(
  time: Extract<EventTime, { allDay: false }>,
  repeat: Repeat | null,
  window: DayWindow,
): Occurrence[] {
  const span = windowInstants(window);
  const length = durationMs(time);
  const until = repeat?.end.kind === "until" ? repeat.end.date : null;
  return (
    timedStarts(time, repeat, span)
      .filter((start) => until === null || plainDateIn(start, time.tz) <= until)
      .map((startsAt) => ({
        allDay: false as const,
        startsAt,
        endsAt: new Date(startsAt.getTime() + length),
      }))
      // An event with no length sits on one instant, which the first day of the window includes.
      .filter(
        (hit) => hit.startsAt < span.to && (hit.endsAt > span.from || hit.startsAt >= span.from),
      )
  );
}

function dateStarts(
  time: Extract<EventTime, { allDay: true }>,
  repeat: Repeat | null,
  window: DayWindow,
): PlainDate[] {
  if (!repeat) return [time.startDate];
  const rule = new RRuleTemporal({
    rruleString: `DTSTART;VALUE=DATE:${time.startDate.replaceAll("-", "")}\nRRULE:${buildRrule(repeat)}`,
    maxIterations: MAX_RULE_STEPS,
  });
  const lookBack = daysBetween(time.startDate, time.endDate);
  const after = Date.parse(`${addPlainDays(window.from, -lookBack)}T00:00:00Z`);
  const before = Date.parse(`${window.to}T00:00:00Z`) + DAY_MS - 1;
  // All-day rules come back as UTC midnight, which is the date itself.
  return rule
    .between(new Date(after), new Date(before), true)
    .map((hit) => new Date(hit.epochMilliseconds).toISOString().slice(0, 10));
}

function expandAllDay(
  time: Extract<EventTime, { allDay: true }>,
  repeat: Repeat | null,
  window: DayWindow,
): Occurrence[] {
  const length = daysBetween(time.startDate, time.endDate);
  const until = repeat?.end.kind === "until" ? repeat.end.date : null;
  return dateStarts(time, repeat, window)
    .filter((start) => until === null || start <= until)
    .map((startDate) => ({
      allDay: true as const,
      startDate,
      endDate: addPlainDays(startDate, length),
    }))
    .filter((hit) => overlapsDays(hit.startDate, hit.endDate, window));
}

function boundedWindow(window: DayWindow): DayWindow {
  const last = addPlainDays(window.from, MAX_WINDOW_DAYS - 1);
  return window.to <= last ? window : { ...window, to: last };
}

/**
 * Occurrences that touch any day of the window, oldest first.
 * Server code only: the library is about 60 KB gzip, so a client component must not import this.
 */
export function occurrencesInWindow(
  time: EventTime,
  repeat: Repeat | null,
  requested: DayWindow,
): Occurrence[] {
  const window = boundedWindow(requested);
  const hits = time.allDay ? expandAllDay(time, repeat, window) : expandTimed(time, repeat, window);
  return hits.slice(0, MAX_OCCURRENCES);
}
