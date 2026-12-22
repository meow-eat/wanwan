import { PageHeader } from "@/components/layout/PageHeader";
import { Screen } from "@/components/layout/Screen";
import { copy } from "@/copy";
import { isPlainDate } from "@/domain/plain-date";
import { requireUser } from "@/features/auth/server/current-user";
import { EventForm } from "@/features/events/components/EventForm";
import { blankValues } from "@/features/events/form-values";
import { loadFormChoices, todayOf } from "@/features/events/server/page-data";
import { routes } from "@/routes";

export const metadata = { title: copy.events.newTitle };

type Props = { searchParams: Promise<{ date?: string; group?: string }> };

export default async function Page({ searchParams }: Props) {
  const user = await requireUser();
  const query = await searchParams;
  const choices = await loadFormChoices(user, null);
  // A link may bring the day (from the calendar) and the group (from the group page).
  const today = todayOf(user);
  const date = query.date && isPlainDate(query.date) ? query.date : today;
  const groupId = choices.groups.some((group) => group.id === query.group) ? query.group! : null;
  return (
    <Screen>
      <PageHeader
        title={copy.events.newTitle}
        back={groupId ? routes.group(groupId) : routes.home}
        close
      />
      <EventForm
        initial={blankValues({ date, hidden: user.hideByDefault, groupId })}
        groups={choices.groups}
        ownCategories={choices.ownCategories}
        groupCategories={choices.groupCategories}
        tz={user.timezone}
        today={today}
      />
    </Screen>
  );
}
