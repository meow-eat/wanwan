import { copy } from "@/copy";
import { daysBetween, type PlainDate, plainDateParts } from "@/domain/plain-date";

const LOCALE = "en-US";

export interface PollDate {
  startDate: PlainDate;
  endDate: PlainDate;
  /** Null for an all-day date. */
  startTime: string | null;
  endTime: string | null;
}

/**
 * An offered date as AddEventPoll.html writes it: "SAT–SUN" over "26–27" for the tile, then
 * "Dec 26 to Dec 27 · all day · 2 days".
 */
export function pollDateLabel(date: PollDate, today: PlainDate) {
  const { startDate, endDate, startTime, endTime } = date;
  const part = (day: PlainDate, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(LOCALE, { timeZone: "UTC", ...options }).format(
      new Date(`${day}T00:00:00Z`),
    );
  // The year is written only when it is not this one, as in the rest of the app.
  const year = (day: PlainDate) =>
    plainDateParts(day).year === plainDateParts(today).year ? undefined : ("numeric" as const);
  const written = (day: PlainDate) =>
    part(day, { month: "short", day: "numeric", year: year(day) });
  const days = daysBetween(startDate, endDate) + 1;
  const oneDay = days === 1;
  const tile = (of: (day: PlainDate) => string) =>
    oneDay ? of(startDate) : `${of(startDate)}–${of(endDate)}`;

  const [first, last] = [written(startDate), written(endDate)];
  const clocks = startTime !== null && endTime !== null;
  const when = () => {
    if (!clocks)
      return [oneDay ? first : copy.poll.range(first, last), copy.events.allDay.toLowerCase()];
    if (oneDay) return [first, `${startTime}–${endTime}`];
    return [copy.poll.range(`${first} ${startTime}`, `${last} ${endTime}`)];
  };
  return {
    weekday: tile((day) => part(day, { weekday: "short" })),
    day: tile((day) => String(plainDateParts(day).day)),
    text: [...when(), ...(oneDay ? [] : [copy.events.days(days)])].join(" · "),
  };
}
