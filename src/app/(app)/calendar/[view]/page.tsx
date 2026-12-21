import { notFound } from "next/navigation";

import { getDb } from "@/db/client";
import { calendarViews } from "@/domain/calendar";
import { systemClock } from "@/domain/clock";
import { plainDateIn } from "@/domain/zoned-time";
import { requireUser } from "@/features/auth/server/current-user";
import { CalendarScreen } from "@/features/calendar/components/CalendarScreen";
import { calendarDateSchema } from "@/features/calendar/schema";
import { getCalendar } from "@/features/calendar/server/service";
import { AddEventFab } from "@/features/today/components/AddEventFab";

type Props = {
  params: Promise<{ view: string }>;
  searchParams: Promise<{ date?: string }>;
};

export default async function CalendarViewPage({ params, searchParams }: Props) {
  const { view: name } = await params;
  const view = calendarViews.find((known) => known === name);
  if (!view) notFound();
  const user = await requireUser();
  const now = systemClock.now();
  // A date that is missing or makes no sense shows today rather than an error.
  const asked = calendarDateSchema.safeParse((await searchParams).date);
  const date = asked.success ? asked.data : plainDateIn(now, user.timezone);
  const calendar = await getCalendar(getDb(), user, { view, date }, now);

  return (
    <>
      <CalendarScreen calendar={calendar} userId={user.id} timeZone={user.timezone} />
      <AddEventFab date={date} />
    </>
  );
}
