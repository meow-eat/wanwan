import type { CalendarView, DayRange } from "@/domain/calendar";
import type { PlainDate } from "@/domain/plain-date";
import { plainDateParts } from "@/domain/plain-date";
import { formatPlainDay } from "@/features/events/format";
import { formatPlainMonthDay } from "@/lib/format-plain-date";

const LOCALE = "en-US";

/** A plain date has no zone, so it is read and written as UTC. */
const format = (date: PlainDate, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(LOCALE, { ...options, timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`),
  );

export const weekdayShort = (date: PlainDate) => format(date, { weekday: "short" });
export const weekdayLetter = (date: PlainDate) => format(date, { weekday: "narrow" });
export const dayNumber = (date: PlainDate) => plainDateParts(date).day;

/** "Dec 14 – 20", or "Dec 28 – Jan 3" across months. */
export function formatDayRange({ from, to }: DayRange) {
  const sameMonth = from.slice(0, 7) === to.slice(0, 7);
  return `${formatPlainMonthDay(from)} – ${sameMonth ? dayNumber(to) : formatPlainMonthDay(to)}`;
}

/** The heading of a view: the day, the week or the month. */
export function viewTitle(view: CalendarView, date: PlainDate, range: DayRange, today: PlainDate) {
  if (view === "day") return formatPlainDay(date, today);
  if (view === "week") return formatDayRange(range);
  return format(date, { month: "long", year: "numeric" });
}
