import { copy } from "@/copy";
import type { RepeatFrequency } from "@/domain/enums";
import { daysBetween, plainDateParts } from "@/domain/plain-date";
import { timezoneCity } from "@/domain/timezone";
import { plainDateIn } from "@/domain/zoned-time";

/** Written once so a locale setting later changes one line (like `domain/timezone.ts`). */
const LOCALE = "en-US";

/** The part of an event the screens write out. */
export interface EventWhen {
  allDay: boolean;
  startDate: string;
  endDate: string;
  startsAt: string | null;
  endsAt: string | null;
  tz: string | null;
}

/** The two lines of a date tile: "19" over "Dec". */
export function formatDateTile(day: string) {
  const at = new Date(`${day}T00:00:00Z`);
  const month = new Intl.DateTimeFormat(LOCALE, { timeZone: "UTC", month: "short" }).format(at);
  return { day: at.getUTCDate(), month };
}

/**
 * The date tile and time words of a list that starts at today. An event that began earlier sits on
 * today and says when it ends, or it would read as one that is over.
 */
export function formatComing(when: Omit<EventWhen, "tz">, timeZone: string, today: string) {
  const dayIn = (instant: string) => plainDateIn(new Date(instant), timeZone);
  const first = when.allDay ? when.startDate : dayIn(when.startsAt!);
  const last = when.allDay ? when.endDate : dayIn(when.endsAt!);
  if (first < today) {
    const lastDay = last === today && !when.allDay ? null : formatPlainDay(last, today);
    const time = when.allDay ? null : clock(new Date(when.endsAt!), timeZone);
    const end = [lastDay, time].filter(Boolean).join(", ");
    return { date: today, words: [`${copy.today.until} ${end}`] };
  }
  if (!when.allDay) return { date: first, words: [clock(new Date(when.startsAt!), timeZone)] };
  const days = daysBetween(first, last) + 1;
  const length = days > 1 ? copy.events.days(days) : null;
  return { date: first, words: [copy.events.allDay, length].filter((word) => word !== null) };
}

/** The clock is 24 hours whatever the locale says (SPEC, Limits). */
const clockOptions: Intl.DateTimeFormatOptions = {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
};

/** "Sat, Dec 19". The year is added for a day outside the current year, as the design leaves it out. */
function dayOf(value: Date, timeZone: string, withYear: boolean) {
  return new Intl.DateTimeFormat(LOCALE, {
    timeZone,
    weekday: "short",
    month: "short",
    day: "numeric",
    year: withYear ? "numeric" : undefined,
  }).format(value);
}

const clock = (value: Date, timeZone: string) =>
  new Intl.DateTimeFormat(LOCALE, { ...clockOptions, timeZone }).format(value);

/** "10:00" for an instant, as the viewer's zone reads it (Today shows only the start). */
export const formatClock = clock;

/** A plain date has no zone: read it as UTC so the viewer's zone cannot move it. */
export const plainDayAt = (value: string, withYear: boolean) =>
  dayOf(new Date(`${value}T00:00:00Z`), "UTC", withYear);

const range = (first: string, last: string, joiner: string) =>
  first === last ? first : `${first}${joiner}${last}`;

/** The day of one plain date, for a form field ("Sat, Dec 19"). */
export function formatPlainDay(value: string, today: string) {
  return plainDayAt(value, plainDateParts(value).year !== plainDateParts(today).year);
}

/**
 * `date` is the day line and `time` the clock line (null for an all-day event), both as the viewer
 * sees them. `zoneNote` is only there when the viewer's zone is not the event's, and says what the
 * start was where the event is ("19:00 Bangkok"). `now` decides whether the year is written.
 */
export function formatEventWhen(when: EventWhen, viewerZone: string, now: Date) {
  const thisYear = plainDateParts(plainDateIn(now, viewerZone)).year;
  if (when.allDay) {
    const withYear = plainDateParts(when.startDate).year !== thisYear;
    return {
      date: range(plainDayAt(when.startDate, withYear), plainDayAt(when.endDate, withYear), " – "),
      time: null,
      zoneNote: null,
    };
  }
  const starts = new Date(when.startsAt!);
  const ends = new Date(when.endsAt!);
  const withYear = plainDateParts(plainDateIn(starts, viewerZone)).year !== thisYear;
  const first = dayOf(starts, viewerZone, withYear);
  const last = dayOf(ends, viewerZone, withYear);
  const eventZone = when.tz!;
  return {
    date: range(first, last, " – "),
    time:
      first === last
        ? range(clock(starts, viewerZone), clock(ends, viewerZone), "–")
        : `${clock(starts, viewerZone)} – ${clock(ends, viewerZone)}`,
    zoneNote:
      eventZone === viewerZone ? null : `${clock(starts, eventZone)} ${timezoneCity(eventZone)}`,
  };
}

const SPECIAL_ORDINALS: Record<number, string> = { 1: "st", 2: "nd", 3: "rd" };
const TEENS = new Set([11, 12, 13]);

function ordinal(day: number) {
  const suffix = TEENS.has(day % 100) ? "th" : (SPECIAL_ORDINALS[day % 10] ?? "th");
  return `${day}${suffix}`;
}

export interface RepeatChoice {
  /** `daily:1`, `weekly:2` ... or `none`; one string so it can be a radio value. */
  key: string;
  frequency: RepeatFrequency | null;
  interval: number;
  label: string;
  /** What the choice means for this event's start ("on Saturdays", "on the 19th"). */
  hint: string;
}

export const repeatKey = (frequency: RepeatFrequency | "", interval: number) =>
  frequency === "" ? "none" : `${frequency}:${interval}`;

/** The repeats the Repeat sheet offers, each worded for the event's own start day. */
export function repeatChoices(startDate: string): RepeatChoice[] {
  const { day } = plainDateParts(startDate);
  const at = new Date(`${startDate}T00:00:00Z`);
  const weekday = new Intl.DateTimeFormat(LOCALE, { timeZone: "UTC", weekday: "long" }).format(at);
  const monthDay = new Intl.DateTimeFormat(LOCALE, {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
  }).format(at);
  const labels = copy.events.repeatChoice;
  const on = copy.events.repeatOn;
  const choice = (
    frequency: RepeatFrequency | null,
    interval: number,
    label: string,
    hint: string,
  ): RepeatChoice => ({
    key: repeatKey(frequency ?? "", interval),
    frequency,
    interval,
    label,
    hint,
  });
  return [
    choice(null, 1, copy.events.noRepeat, copy.events.noRepeatHint),
    choice("daily", 1, labels.daily, ""),
    choice("weekly", 1, labels.weekly, on.weekday(weekday)),
    choice("weekly", 2, labels.biweekly, on.weekday(weekday)),
    choice("monthly", 1, labels.monthly, on.monthDay(ordinal(day))),
    choice("yearly", 1, labels.yearly, on.yearDay(monthDay)),
  ];
}
