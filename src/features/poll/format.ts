import { copy } from "@/copy";
import { daysBetween, type PlainDate, plainDateParts } from "@/domain/plain-date";
import { plainDateIn } from "@/domain/zoned-time";
import { formatClock, formatEventWhen } from "@/features/events/format";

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
  // For a title or a button: "Sat, Dec 26", with the start time when there is one.
  const day = `${part(startDate, { weekday: "short" })}, ${first}`;
  const short = !oneDay ? copy.poll.range(first, last) : clocks ? `${day} · ${startTime}` : day;
  return {
    short,
    weekday: tile((day) => part(day, { weekday: "short" })),
    day: tile((day) => String(plainDateParts(day).day)),
    text: [...when(), ...(oneDay ? [] : [copy.events.days(days)])].join(" · "),
  };
}

/** An offered date as stored (instants or days), written in the viewer's zone. */
export function optionLabel(
  option: {
    allDay: boolean;
    startDate: PlainDate;
    endDate: PlainDate;
    startsAt: string | null;
    endsAt: string | null;
    tz: string | null;
  },
  viewerZone: string,
  today: PlainDate,
) {
  if (option.allDay) {
    return {
      ...pollDateLabel({ ...option, startTime: null, endTime: null }, today),
      zoneNote: null,
    };
  }
  const [starts, ends] = [new Date(option.startsAt!), new Date(option.endsAt!)];
  // Where the date was offered, if that is another zone. `today` only decides how years show.
  const { zoneNote } = formatEventWhen(option, viewerZone, new Date(`${today}T00:00:00Z`));
  const label = pollDateLabel(
    {
      startDate: plainDateIn(starts, viewerZone),
      endDate: plainDateIn(ends, viewerZone),
      startTime: formatClock(starts, viewerZone),
      endTime: formatClock(ends, viewerZone),
    },
    today,
  );
  return { ...label, zoneNote };
}
