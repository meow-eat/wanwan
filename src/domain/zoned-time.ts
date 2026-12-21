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
 * The instant a wall-clock time happens in a zone. The offset is read twice: the offset at the
 * same time in UTC can differ from the one at the local time when a DST step falls between them.
 * A time that does not exist (the hour skipped in spring) lands one hour later.
 */
export function instantAt(date: PlainDate, time: string, timeZone: string): Date {
  const guess = Date.parse(`${date}T${time}:00Z`);
  const firstTry = guess - zoneOffsetMs(new Date(guess), timeZone);
  return new Date(guess - zoneOffsetMs(new Date(firstTry), timeZone));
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
