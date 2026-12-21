import { Pencil } from "lucide-react";

import { PageHeader } from "@/components/layout/PageHeader";
import { Screen } from "@/components/layout/Screen";
import { iconSize } from "@/components/ui/icon-size";
import { IconLink } from "@/components/ui/IconButton";
import { copy } from "@/copy";
import { systemClock } from "@/domain/clock";
import { EventDetail } from "@/features/events/components/EventDetail";
import { requireEvent } from "@/features/events/server/page-data";
import { routes } from "@/routes";

export const metadata = { title: copy.events.detailTitle };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { user, event } = await requireEvent((await params).id);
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
      <EventDetail event={event} viewerZone={user.timezone} now={systemClock.now()} />
    </Screen>
  );
}
