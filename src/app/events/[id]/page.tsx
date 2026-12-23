import { Pencil } from "lucide-react";

import { PageHeader } from "@/components/layout/PageHeader";
import { Screen } from "@/components/layout/Screen";
import { iconSize } from "@/components/ui/icon-size";
import { IconLink } from "@/components/ui/IconButton";
import { copy } from "@/copy";
import { getDb } from "@/db/client";
import { systemClock } from "@/domain/clock";
import { EventDetail } from "@/features/events/components/EventDetail";
import { requireEvent } from "@/features/events/server/page-data";
import { RsvpCard } from "@/features/rsvp/components/RsvpCard";
import { getRsvps } from "@/features/rsvp/server/service";
import { routes } from "@/routes";

export const metadata = { title: copy.events.detailTitle };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { user, event } = await requireEvent((await params).id);
  const rsvp = await getRsvps(getDb(), user.id, event.id, systemClock.now());
  return (
    <Screen>
      <PageHeader
        back={routes.home}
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
        now={systemClock.now()}
        rsvp={
          rsvp && (
            <RsvpCard eventId={event.id} userId={user.id} initial={rsvp} repeats={!!event.repeat} />
          )
        }
      />
    </Screen>
  );
}
