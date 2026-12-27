import { endsBeforeStart } from "./event-time";
import type { PlainDate } from "./plain-date";
import type { EventTime } from "./recurrence";

const keyOf = (time: EventTime) =>
  time.allDay
    ? `day:${time.startDate}:${time.endDate}`
    : `at:${time.startsAt.getTime()}:${time.endsAt.getTime()}`;

/** Over already. An all-day option lasts to the end of its last day. */
const isPast = (time: EventTime, now: Date, today: PlainDate) =>
  time.allDay ? time.endDate < today : time.endsAt <= now;

/**
 * Why a list of offered dates cannot be voted on, or null. Dates that only overlap are fine: they
 * are different choices.
 */
export function pollOptionsError(
  options: EventTime[],
  now: Date,
  today: PlainDate,
): "endBeforeStart" | "pollPast" | "pollDuplicate" | null {
  if (options.some(endsBeforeStart)) return "endBeforeStart";
  if (options.some((time) => isPast(time, now, today))) return "pollPast";
  return new Set(options.map(keyOf)).size < options.length ? "pollDuplicate" : null;
}
