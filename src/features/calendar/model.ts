import { type DayRange, isBar } from "@/domain/calendar";
import { occurrenceSpan } from "@/domain/event-days";
import { eachPlainDate, type PlainDate } from "@/domain/plain-date";
import type { Occurrence } from "@/domain/recurrence";
import type { OccurrenceView } from "@/features/events/server/view";

export function toOccurrence(event: OccurrenceView): Occurrence {
  if (event.allDay) return { allDay: true, startDate: event.startDate!, endDate: event.endDate! };
  return { allDay: false, startsAt: new Date(event.startsAt!), endsAt: new Date(event.endsAt!) };
}

export interface CalendarItem {
  event: OccurrenceView;
  key: string;
  first: PlainDate;
  last: PlainDate;
  /** Drawn as one connected bar instead of on each day by itself. */
  bar: boolean;
}

/** Each event with the days it covers in the viewer's zone. */
export function toItems(events: readonly OccurrenceView[], timeZone: string): CalendarItem[] {
  return events.map((event) => {
    const occurrence = toOccurrence(event);
    const key = `${event.eventId}-${event.startsAt ?? event.startDate}`;
    const bar = isBar(occurrence, timeZone);
    return { event, key, bar, ...occurrenceSpan(occurrence, timeZone) };
  });
}

export const isOn = (item: CalendarItem, day: PlainDate) => item.first <= day && item.last >= day;

export const daysOf = ({ from, to }: DayRange) => eachPlainDate(from, to);
