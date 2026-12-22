import { SectionTitle } from "@/components/ui/Card";
import { copy } from "@/copy";
import { EventRow } from "@/features/events/components/EventRow";
import type { OccurrenceView } from "@/features/events/server/view";

/** The events of the day, by time. Nothing is drawn when there are none. */
export function ScheduleSection({
  events,
  timeZone,
  today,
}: {
  events: OccurrenceView[];
  timeZone: string;
  today: string;
}) {
  if (events.length === 0) return null;
  return (
    <section className="px-page">
      <SectionTitle tight>{copy.today.scheduleTitle(events.length)}</SectionTitle>
      <ul className="flex flex-col gap-2">
        {events.map((event) => (
          <li key={`${event.eventId}-${event.startsAt ?? event.startDate}`}>
            <EventRow event={event} timeZone={timeZone} today={today} />
          </li>
        ))}
      </ul>
    </section>
  );
}
