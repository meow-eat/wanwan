import { getDb } from "@/db/client";
import { systemClock } from "@/domain/clock";
import { requireUser } from "@/features/auth/server/current-user";
import { formatPlainDay } from "@/features/events/format";
import { AddEventFab } from "@/features/today/components/AddEventFab";
import { ScheduleSection } from "@/features/today/components/ScheduleSection";
import { SpecialDaysSection } from "@/features/today/components/SpecialDaysSection";
import { TodayHeader } from "@/features/today/components/TodayHeader";
import { getToday } from "@/features/today/server/service";
import { TodayTodos } from "@/features/todos/components/TodayTodos";

export default async function HomePage() {
  const user = await requireUser();
  const { date, events, specialDays, todos } = await getToday(getDb(), user, systemClock.now());
  const clearDay = events.length === 0 && specialDays.length === 0;

  return (
    <>
      <TodayHeader user={user} day={formatPlainDay(date, date)} />
      <SpecialDaysSection days={specialDays} />
      <ScheduleSection events={events} timeZone={user.timezone} today={date} />
      <TodayTodos todos={todos} today={date} clearDay={clearDay} />
      <AddEventFab />
    </>
  );
}
