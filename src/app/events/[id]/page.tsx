import { Pencil } from "lucide-react";

import { PageHeader } from "@/components/layout/PageHeader";
import { Screen } from "@/components/layout/Screen";
import { iconSize } from "@/components/ui/icon-size";
import { IconLink } from "@/components/ui/IconButton";
import { copy } from "@/copy";
import { systemClock } from "@/domain/clock";
import { plainDateIn } from "@/domain/zoned-time";
import { CommentsCard } from "@/features/comments/components/CommentsCard";
import { loadThread } from "@/features/comments/server/page-data";
import { EventDetail } from "@/features/events/components/EventDetail";
import { requireEvent } from "@/features/events/server/page-data";
import { PollBoard } from "@/features/poll/components/PollBoard";
import { loadPollBoard } from "@/features/poll/server/page-data";
import { RsvpCard } from "@/features/rsvp/components/RsvpCard";
import { loadRsvps } from "@/features/rsvp/server/page-data";
import { routes } from "@/routes";

export const metadata = { title: copy.events.detailTitle };

/** A vote is its own page in the design: named, and it leads back to its group. */
const headerOf = (polling: boolean, groupHref: string) =>
  polling ? { title: copy.poll.title, back: groupHref } : { back: routes.home };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { user, event } = await requireEvent((await params).id);
  const polling = event.status === "polling";
  const [rsvp, thread, board] = await Promise.all([
    loadRsvps(user.id, event.id),
    loadThread(user.id, event.id),
    polling ? loadPollBoard(user, event.id) : null,
  ]);
  const now = systemClock.now();
  const groupHref = event.group ? routes.group(event.group.id) : routes.home;
  return (
    <Screen>
      <PageHeader
        {...headerOf(polling, groupHref)}
        action={
          event.canEdit ? (
            <IconLink href={routes.editEvent(event.id)} label={copy.events.editTitle}>
              <Pencil size={iconSize.sm} aria-hidden />
            </IconLink>
          ) : undefined
        }
      />
      <EventDetail
        event={event}
        viewerZone={user.timezone}
        now={now}
        rsvp={
          rsvp && (
            // The card keeps its answers in state, so a move to another group starts a new one.
            <RsvpCard
              key={event.group?.id}
              eventId={event.id}
              userId={user.id}
              initial={rsvp}
              repeats={!!event.repeat}
            />
          )
        }
        poll={
          board && (
            <PollBoard
              eventId={event.id}
              userId={user.id}
              initial={board}
              viewerZone={user.timezone}
              today={plainDateIn(now, user.timezone)}
              groupHref={groupHref}
            />
          )
        }
        comments={
          thread && (
            <CommentsCard
              eventId={event.id}
              initial={thread}
              viewerZone={user.timezone}
              today={plainDateIn(now, user.timezone)}
            />
          )
        }
      />
    </Screen>
  );
}
