import { eachPlainDate, type PlainDate } from "./plain-date";
import type { Occurrence } from "./recurrence";
import { plainDateIn } from "./zoned-time";

/**
 * The first and last day an occurrence covers, in the viewer's zone. A timed event moves with
 * the zone; an all-day event does not. An event that ends exactly at midnight does not spill
 * into the next day, and an event with no length stays on its start day.
 */
export function occurrenceSpan(
  occurrence: Occurrence,
  viewerZone: string,
): { first: PlainDate; last: PlainDate } {
  if (occurrence.allDay) return { first: occurrence.startDate, last: occurrence.endDate };
  const first = plainDateIn(occurrence.startsAt, viewerZone);
  const lastMoment =
    occurrence.endsAt > occurrence.startsAt
      ? new Date(occurrence.endsAt.getTime() - 1)
      : occurrence.startsAt;
  return { first, last: plainDateIn(lastMoment, viewerZone) };
}

export function occurrenceDays(occurrence: Occurrence, viewerZone: string): PlainDate[] {
  const { first, last } = occurrenceSpan(occurrence, viewerZone);
  return eachPlainDate(first, last);
}
