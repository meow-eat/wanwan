import { copy } from "@/copy";
import type { SpecialDayRepeat } from "@/domain/enums";
import { plainDateParts } from "@/domain/plain-date";

/** Written once so a locale setting later changes one line (like `features/events/format.ts`). */
const LOCALE = "en-US";

/** A plain date has no zone: read it as UTC so the viewer's zone cannot move it. */
const dateAt = (value: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(LOCALE, { ...options, timeZone: "UTC" }).format(
    new Date(`${value}T00:00:00Z`),
  );

export const formatDayWithYear = (value: string) =>
  dateAt(value, { month: "short", day: "numeric", year: "numeric" });

const formatDayOfYear = (value: string) => dateAt(value, { month: "short", day: "numeric" });

/** 1st, 2nd, 3rd, 4th ... 11th, 12th, 13th, 21st. */
function ordinal(day: number) {
  const rule = new Intl.PluralRules(LOCALE, { type: "ordinal" }).select(day);
  const suffix = { one: "st", two: "nd", few: "rd", other: "th", zero: "th", many: "th" }[rule];
  return `${day}${suffix}`;
}

/**
 * The line under a name in the list, as the design writes it: "Nov 10 · yearly",
 * "Every 30th · monthly". A day that happens once, or an anniversary, shows its year.
 */
export function describeSpecialDay(day: { date: string; repeat: SpecialDayRepeat; kind: string }) {
  const word = copy.specialDays.repeatWord[day.repeat];
  if (day.repeat === "monthly") {
    return `${copy.specialDays.everyDay(ordinal(plainDateParts(day.date).day))} · ${word}`;
  }
  const withYear = day.repeat === "once" || day.kind === "anniversary";
  return `${withYear ? formatDayWithYear(day.date) : formatDayOfYear(day.date)} · ${word}`;
}
