import { endsBeforeStart } from "./event-time";
import type { PlainDate } from "./plain-date";
import type { EventTime } from "./recurrence";

const keyOf = (time: EventTime) =>
  time.allDay
    ? `day:${time.startDate}:${time.endDate}`
    : `at:${time.startsAt.getTime()}:${time.endsAt.getTime()}`;

/** Over already. An all-day option lasts to the end of its last day. */
export const isPastOption = (time: EventTime, now: Date, today: PlainDate) =>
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
  if (options.some((time) => isPastOption(time, now, today))) return "pollPast";
  return new Set(options.map(keyOf)).size < options.length ? "pollDuplicate" : null;
}

/**
 * Why one more date cannot join the list, or null. A date already on it that has run out since is
 * not the new one's fault, so the list is only read to find the same date.
 */
export function pollDraftError(draft: EventTime, taken: EventTime[], now: Date, today: PlainDate) {
  const own = pollOptionsError([draft], now, today);
  if (own) return own;
  return taken.some((time) => keyOf(time) === keyOf(draft)) ? "pollDuplicate" : null;
}
