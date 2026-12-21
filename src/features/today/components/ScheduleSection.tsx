import Link from "next/link";

import { SectionTitle } from "@/components/ui/Card";
import { copy } from "@/copy";
import { categoryStyle } from "@/features/categories/components/category-style";
import { formatClock } from "@/features/events/format";
import type { OccurrenceView } from "@/features/events/server/view";
import { cn } from "@/lib/cn";
import { routes } from "@/routes";

/** "Health · Just me · Thonglor": what it is, whose it is, where. Each part is left out if empty. */
function subtitleOf(event: OccurrenceView) {
  return [event.category?.name, event.groupName ?? copy.today.justMe, event.place]
    .filter(Boolean)
    .join(" · ");
}

function EventRow({ event, timeZone }: { event: OccurrenceView; timeZone: string }) {
  const bar = event.category ? categoryStyle[event.category.color].bar : "bg-border-dashed";
  return (
    <Link
      href={routes.event(event.eventId)}
      className="rounded-card border-border bg-surface flex items-center gap-3 border px-3 py-2.5"
    >
      <span className="text-small w-11 flex-none text-right font-extrabold">
        {event.allDay ? (
          <span className="text-meta text-text-muted">{copy.today.allDay}</span>
        ) : (
          <time dateTime={event.startsAt!}>{formatClock(new Date(event.startsAt!), timeZone)}</time>
        )}
      </span>
      <span aria-hidden className={cn("h-event-bar w-1 flex-none rounded-xs", bar)} />
      <span className="min-w-0 flex-1">
        <span className="text-body block truncate font-bold">{event.title}</span>
        <span className="text-text-muted text-meta block truncate">{subtitleOf(event)}</span>
      </span>
    </Link>
  );
}

/** The events of the day, by time. Nothing is drawn when there are none. */
export function ScheduleSection({
  events,
  timeZone,
}: {
  events: OccurrenceView[];
  timeZone: string;
}) {
  if (events.length === 0) return null;
  return (
    <section className="px-page">
      <SectionTitle tight>{copy.today.scheduleTitle(events.length)}</SectionTitle>
      <ul className="flex flex-col gap-2">
        {events.map((event) => (
          <li key={`${event.eventId}-${event.startsAt ?? event.startDate}`}>
            <EventRow event={event} timeZone={timeZone} />
          </li>
        ))}
      </ul>
    </section>
  );
}
