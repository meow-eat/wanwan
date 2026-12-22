import { getDb } from "@/db/client";
import { systemClock } from "@/domain/clock";
import { requireUser } from "@/features/auth/server/current-user";
import { calendarDateSchema } from "@/features/calendar/schema";
import { formatPlainDay } from "@/features/events/format";
import { AddEventFab } from "@/features/today/components/AddEventFab";
import { ScheduleSection } from "@/features/today/components/ScheduleSection";
import { SpecialDaysSection } from "@/features/today/components/SpecialDaysSection";
import { TodayHeader } from "@/features/today/components/TodayHeader";
import { WeekStrip } from "@/features/today/components/WeekStrip";
import { getToday } from "@/features/today/server/service";
import { TodayTodos } from "@/features/todos/components/TodayTodos";

type Props = { searchParams: Promise<{ date?: string }> };

export default async function HomePage({ searchParams }: Props) {
  const user = await requireUser();
  // A date that is missing or makes no sense shows today.
  const asked = calendarDateSchema.safeParse((await searchParams).date);
  const { today, date, events, specialDays, todos } = await getToday(
    getDb(),
    user,
    systemClock.now(),
    asked.success ? asked.data : undefined,
  );
  const clearDay = events.length === 0 && specialDays.length === 0;

  return (
    <>
      <TodayHeader user={user} date={date} day={formatPlainDay(date, today)} />
      <WeekStrip today={today} selected={date} />
      <SpecialDaysSection days={specialDays} />
      <ScheduleSection events={events} timeZone={user.timezone} today={date} />
      <TodayTodos
        key={date}
        todos={todos}
        today={today}
        day={date}
        // A past day has nothing to plan, so it gets no invitation to add something.
        clearDay={clearDay && date >= today}
      />
      <AddEventFab date={date} />
    </>
  );
}
