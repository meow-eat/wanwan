import { DAY_MS } from "./days";
import { formatPlainDate, type PlainDate } from "./plain-date";

interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

const SECOND_MS = 1000;
type PartName = keyof ZonedParts;

/**
 * Wall-clock parts of an instant in a zone. Read from `formatToParts` with numeric fields, so
 * the result does not depend on which locale the server runs in. `h23` avoids the "24:00" some
 * runtimes print at midnight.
 */
export function zonedParts(instant: Date, timeZone: string): ZonedParts {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(instant);
  const read = (type: PartName) => Number(parts.find((p) => p.type === type)?.value);
  return {
    year: read("year"),
    month: read("month"),
    day: read("day"),
    hour: read("hour"),
    minute: read("minute"),
    second: read("second"),
  };
}

export function plainDateIn(instant: Date, timeZone: string): PlainDate {
  const { year, month, day } = zonedParts(instant, timeZone);
  return formatPlainDate(year, month, day);
}

/** How far the zone is ahead of UTC at this instant, in ms. Changes twice a year where DST applies. */
export function zoneOffsetMs(instant: Date, timeZone: string): number {
  const p = zonedParts(instant, timeZone);
  const asIfUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asIfUtc - Math.floor(instant.getTime() / SECOND_MS) * SECOND_MS;
}

/**
 * The instant a wall-clock time happens in a zone. The zone has one offset before a DST step and
 * another after it (steps are more than a day apart), so there are two candidates, and a
 * candidate is right when the zone really uses its offset at that instant. When the clock goes
 * back a time happens twice and the first is taken. When it jumps forward the time does not
 * exist, and the offset from before the step puts it one hour later, east and west of UTC alike.
 */
export function instantAt(date: PlainDate, time: string, timeZone: string): Date {
  const guess = Date.parse(`${date}T${time}:00Z`);
  const before = zoneOffsetMs(new Date(guess - DAY_MS), timeZone);
  const after = zoneOffsetMs(new Date(guess + DAY_MS), timeZone);
  for (const offset of [before, after]) {
    const instant = new Date(guess - offset);
    if (zoneOffsetMs(instant, timeZone) === offset) return instant;
  }
  return new Date(guess - before);
}

/** The first instant of a local day. */
export function startOfDayIn(date: PlainDate, timeZone: string): Date {
  return instantAt(date, "00:00", timeZone);
}

/** `20270314T190000`: the local time of an instant, in the form an RRULE DTSTART uses. */
export function wallClockStamp(instant: Date, timeZone: string): string {
  const p = zonedParts(instant, timeZone);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${String(p.year).padStart(4, "0")}${pad(p.month)}${pad(p.day)}T${pad(p.hour)}${pad(p.minute)}${pad(p.second)}`;
}
