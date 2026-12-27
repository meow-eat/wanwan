import { redirect } from "next/navigation";

import { PageHeader } from "@/components/layout/PageHeader";
import { Screen } from "@/components/layout/Screen";
import { Callout } from "@/components/ui/Callout";
import { copy } from "@/copy";
import { EventForm } from "@/features/events/components/EventForm";
import { valuesOfEvent, valuesOfPoll } from "@/features/events/form-values";
import { loadFormChoices, requireEvent, todayOf } from "@/features/events/server/page-data";
import { routes } from "@/routes";

export const metadata = { title: copy.events.editTitle };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { user, event } = await requireEvent((await params).id);
  // Someone who may read but not change it sees the detail page, not a form that would fail.
  if (!event.canEdit) redirect(routes.event(event.id));
  const choices = await loadFormChoices(user, event.group?.id ?? null);
  return (
    <Screen>
      <PageHeader title={copy.events.editTitle} back={routes.event(event.id)} />
      <div className="px-page pb-2">
        <Callout tone="warning" compact>
          {event.group?.kind === "duo" ? copy.events.duoBoth : copy.events.onlyCreator}
        </Callout>
      </div>
      <EventForm
        initial={
          event.status === "polling" ? valuesOfPoll(event, todayOf(user)) : valuesOfEvent(event)
        }
        groups={choices.groups}
        ownCategories={choices.ownCategories}
        groupCategories={choices.groupCategories}
        // Times were typed in the event's own zone, and are sent back in it.
        tz={(event.status === "scheduled" && event.tz) || user.timezone}
        today={todayOf(user)}
        existing={{
          id: event.id,
          updatedAt: event.updatedAt,
          repeatWord: event.repeat
            ? copy.events.repeatWord(event.repeat.frequency, event.repeat.interval)
            : null,
          canMove: event.canMove,
        }}
      />
    </Screen>
  );
}
