import { EyeOff } from "lucide-react";

import { iconSize } from "@/components/ui/icon-size";
import { copy } from "@/copy";

import { formatComing, formatDateTile } from "../format";
import type { OccurrenceView } from "../server/view";
import { creatorWords } from "./creator-words";
import { DateTile } from "./DateTile";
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
  return (
    <EventCard
      eventId={event.eventId}
      title={event.title}
      subtitle={[...words, creatorWords(event)].filter(Boolean).join(" · ")}
      lead={
        <time dateTime={date} className="flex-none">
          <DateTile {...tile} />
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
