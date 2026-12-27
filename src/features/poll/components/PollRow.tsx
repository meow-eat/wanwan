import { Chip } from "@/components/ui/Chip";
import { copy } from "@/copy";
import { creatorWords } from "@/features/events/components/creator-words";
import { EventCard } from "@/features/events/components/EventCard";

type Poll = {
  eventId: string;
  title: string;
  voted: number;
  members: number;
  byMe: boolean;
  creatorName: string | null;
};

/** A vote on its group's page. It has no date yet, so a "?" stands where the date goes. */
export function PollRow({ poll, closed }: { poll: Poll; closed: boolean }) {
  const t = copy.poll;
  return (
    <EventCard
      eventId={poll.eventId}
      title={poll.title}
      // A deleted group takes no more votes, and its design row names nobody.
      subtitle={
        closed
          ? t.votingClosed(poll.voted, poll.members)
          : [t.voting(poll.voted, poll.members), creatorWords(poll)].filter(Boolean).join(" · ")
      }
      lead={
        <span className="rounded-chip border-border-dashed text-accent flex w-11 flex-none flex-col items-center border-[1.5px] border-dashed py-1">
          <span aria-hidden className="text-card font-extrabold">
            ?
          </span>
          <span className="text-meta font-extrabold uppercase">{copy.poll.badge}</span>
        </span>
      }
      mark={closed ? undefined : <Chip>{t.vote}</Chip>}
    />
  );
}
