import { DAY_MS } from "./days";

/** A calendar day with no time and no zone, written `2027-03-14`: how all-day events, to-dos and special days are stored. */
export type PlainDate = string;

const PLAIN_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
/** Day 1 is Monday, as ISO 8601 numbers it; plan tasks store weekdays the same way. */
const SUNDAY_ISO = 7;
const MONTHS_PER_YEAR = 12;

function utcMs(date: PlainDate): number {
  return Date.parse(`${date}T00:00:00Z`);
}

function fromUtcMs(ms: number): PlainDate {
  return new Date(ms).toISOString().slice(0, 10);
}

/** Rejects `2027-02-30`, which Date would quietly roll into March. */
export function isPlainDate(value: string): boolean {
  if (!PLAIN_DATE_PATTERN.test(value)) return false;
  const ms = utcMs(value);
  return !Number.isNaN(ms) && fromUtcMs(ms) === value;
}

export function addPlainDays(date: PlainDate, days: number): PlainDate {
  return fromUtcMs(utcMs(date) + days * DAY_MS);
}

/** Whole days from `from` to `to`; negative when `to` is earlier. */
export function daysBetween(from: PlainDate, to: PlainDate): number {
  return Math.round((utcMs(to) - utcMs(from)) / DAY_MS);
}

export function isoWeekday(date: PlainDate): number {
  const day = new Date(utcMs(date)).getUTCDay();
  return day === 0 ? SUNDAY_ISO : day;
}

export function plainDateParts(date: PlainDate): { year: number; month: number; day: number } {
  const match = PLAIN_DATE_PATTERN.exec(date);
  if (!match) throw new RangeError(`Not a plain date: ${date}`);
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

export function formatPlainDate(year: number, month: number, day: number): PlainDate {
  const pad = (n: number, width: number) => String(n).padStart(width, "0");
  return `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** About ten years: far beyond any plan or event, small enough that one call cannot exhaust memory. */
const MAX_EACH_DAYS = 3660;

/**
 * Every day from `from` to `to`, both included; empty when `to` is before `from`.
 * Throws past `MAX_EACH_DAYS`: a service must validate user dates first, so this only fires on a bug.
 */
export function eachPlainDate(from: PlainDate, to: PlainDate): PlainDate[] {
  const count = daysBetween(from, to) + 1;
  if (count > MAX_EACH_DAYS) throw new RangeError(`Date span of ${count} days is too long`);
  return Array.from({ length: Math.max(0, count) }, (_, i) => addPlainDays(from, i));
}

/** Months as a running number, so a loop can step over year ends without special cases. */
export function monthIndex(date: PlainDate): number {
  const { year, month } = plainDateParts(date);
  return year * MONTHS_PER_YEAR + (month - 1);
}

export function monthIndexParts(index: number): { year: number; month: number } {
  return { year: Math.floor(index / MONTHS_PER_YEAR), month: (index % MONTHS_PER_YEAR) + 1 };
}
