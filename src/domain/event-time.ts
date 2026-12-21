import type { PlainDate } from "./plain-date";
import type { EventTime } from "./recurrence";
import { instantAt, zonedParts } from "./zoned-time";

/** All-day events have no zone, so the end date of their repeat is read as a UTC day. */
export const ALL_DAY_ZONE = "UTC";

/** What the form and the API carry: dates, and times only for an event that is not all-day. */
export interface EventTimeFields {
  startDate: PlainDate;
  endDate: PlainDate;
  startTime: string | null;
  endTime: string | null;
  tz: string;
}

/** A time with no start and end clock is an all-day event, so the "all day" flag is not sent. */
export function toEventTime(fields: EventTimeFields): EventTime {
  const { startDate, endDate, startTime, endTime, tz } = fields;
  if (startTime === null || endTime === null) return { allDay: true, startDate, endDate };
  return {
    allDay: false,
    startsAt: instantAt(startDate, startTime, tz),
    endsAt: instantAt(endDate, endTime, tz),
    tz,
  };
}

export function endsBeforeStart(time: EventTime): boolean {
  return time.allDay ? time.endDate < time.startDate : time.endsAt < time.startsAt;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** The reverse of `toEventTime`, for filling the edit form in the event's own zone. */
export function toEventTimeFields(time: EventTime): Omit<EventTimeFields, "tz"> {
  if (time.allDay) {
    return {
      startDate: time.startDate,
      endDate: time.endDate,
      startTime: null,
      endTime: null,
    };
  }
  const part = (instant: Date) => {
    const p = zonedParts(instant, time.tz);
    return {
      date: `${String(p.year).padStart(4, "0")}-${pad(p.month)}-${pad(p.day)}`,
      clock: `${pad(p.hour)}:${pad(p.minute)}`,
    };
  };
  const start = part(time.startsAt);
  const end = part(time.endsAt);
  return { startDate: start.date, endDate: end.date, startTime: start.clock, endTime: end.clock };
}
