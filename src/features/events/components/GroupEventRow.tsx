import { EyeOff } from "lucide-react";

import { iconSize } from "@/components/ui/icon-size";
import { copy } from "@/copy";

import { formatComing, formatDateTile } from "../format";
import type { OccurrenceView } from "../server/view";
import { EventCard } from "./EventCard";

/** An event on its group's page, where the date matters more than the group. */
export function GroupEventRow({
  event,
  timeZone,
  today,
}: {
  event: OccurrenceView;
  timeZone: string;
  today: string;
}) {
  const { date, words } = formatComing(
    { ...event, startDate: event.startDate!, endDate: event.endDate! },
    timeZone,
    today,
  );
  const tile = formatDateTile(date);
  const who = event.byMe
    ? copy.groups.eventByYou
    : event.creatorName && copy.groups.eventBy(event.creatorName);
  return (
    <EventCard
      eventId={event.eventId}
      title={event.title}
      subtitle={[...words, who].filter(Boolean).join(" · ")}
      lead={
        <time
          dateTime={date}
          className="rounded-chip bg-cat-movie-bg text-cat-movie-fg flex w-11 flex-none flex-col items-center py-1"
        >
          <span className="text-card font-extrabold">{tile.day}</span>
          <span className="text-meta font-extrabold uppercase">{tile.month}</span>
        </time>
      }
      mark={
        event.hidden ? (
          <span
            role="img"
            aria-label={copy.events.hiddenLine}
            className="text-text-muted flex-none"
          >
            <EyeOff size={iconSize.sm} aria-hidden />
          </span>
        ) : undefined
      }
    />
  );
}
