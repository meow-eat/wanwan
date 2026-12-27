import { copy } from "@/copy";
import { creatorWords } from "@/features/events/components/creator-words";
import { EventCard } from "@/features/events/components/EventCard";

type Poll = {
  eventId: string;
  title: string;
  options: number;
  byMe: boolean;
  creatorName: string | null;
};

/** A vote on its group's page. It has no date yet, so a "?" stands where the date goes. */
export function PollRow({ poll }: { poll: Poll }) {
  return (
    <EventCard
      eventId={poll.eventId}
      title={poll.title}
      subtitle={[copy.poll.choosing, copy.poll.dateCount(poll.options), creatorWords(poll)]
        .filter(Boolean)
        .join(" · ")}
      lead={
        <span className="rounded-chip border-border-dashed text-accent flex w-11 flex-none flex-col items-center border-[1.5px] border-dashed py-1">
          <span aria-hidden className="text-card font-extrabold">
            ?
          </span>
          <span className="text-meta font-extrabold uppercase">{copy.poll.badge}</span>
        </span>
      }
    />
  );
}
