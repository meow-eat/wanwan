import Link from "next/link";

import { buttonClass } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { copy } from "@/copy";
import { getDb } from "@/db/client";
import { systemClock } from "@/domain/clock";
import { plainDateIn } from "@/domain/zoned-time";
import { GroupEventRow } from "@/features/events/components/GroupEventRow";
import { listComingGroupEvents } from "@/features/events/server/service";
import { requireGroup } from "@/features/groups/server/current";
import { PollRow } from "@/features/poll/components/PollRow";
import { listGroupPolls } from "@/features/poll/server/service";
import { AddEventFab } from "@/features/today/components/AddEventFab";
import { routes } from "@/routes";

export const metadata = { title: copy.groups.events };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { user, group } = await requireGroup((await params).id);
  const now = systemClock.now();
  const [events, polls] = await Promise.all([
    listComingGroupEvents(getDb(), user, group.id, now),
    listGroupPolls(getDb(), user.id, group.id, now),
  ]);
  const today = plainDateIn(now, user.timezone);
  const active = group.status === "active";
  const t = copy.groups;

  if (events.length === 0 && polls.length === 0) {
    return (
      <EmptyState
        heading="h2"
        mascot="calendar"
        title={t.noEvents}
        body={active ? t.noEventsBody : t.noEventsArchived}
      >
        {active && (
          <Link href={routes.newEventIn(group.id)} className={buttonClass()}>
            {t.addEvent}
          </Link>
        )}
      </EmptyState>
    );
  }
  return (
    <>
      <ul className="px-page flex flex-col gap-2 pt-3">
        {polls.map((poll) => (
          <li key={poll.eventId}>
            <PollRow poll={poll} closed={!active} />
          </li>
        ))}
        {events.map((event) => (
          <li key={`${event.eventId}-${event.startsAt ?? event.startDate}`}>
            <GroupEventRow event={event} timeZone={user.timezone} today={today} />
          </li>
        ))}
      </ul>
      <p className="px-page text-text-muted text-small pt-3 text-center">
        {active ? t.eventsReach : t.eventsReachArchived}
      </p>
      {active && <AddEventFab groupId={group.id} />}
    </>
  );
}
