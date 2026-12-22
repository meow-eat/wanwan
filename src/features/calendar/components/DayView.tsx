import Link from "next/link";

import { copy } from "@/copy";
import { cn } from "@/lib/cn";
import { routes } from "@/routes";

import { type CalendarItem, isOn } from "../model";
import type { Calendar } from "../server/service";
import { sourceOfEvent, sourceStyle } from "../sources";
import { DayTodos } from "./DayTodos";
import { HourGrid } from "./HourGrid";
import { SpecialDayLine } from "./SpecialDayLine";

type Props = {
  calendar: Calendar;
  items: CalendarItem[];
  specialDays: Calendar["specialDays"];
  timeZone: string;
};

function AllDayRow({ item }: { item: CalendarItem }) {
  const { event } = item;
  return (
    <Link
      href={routes.event(event.eventId)}
      className={cn(
        "rounded-chip bg-surface text-body min-h-touch flex items-center gap-2 border-l-4 px-3 font-extrabold",
        sourceStyle[sourceOfEvent(event).color].edge,
      )}
    >
      <span className="truncate">{event.title}</span>
      <span className="text-text-muted text-meta flex-none">{copy.calendar.allDay}</span>
    </Link>
  );
}

/** Special days and all-day events first, then the to-dos, then the hours. */
export function DayView({ calendar, items, specialDays, timeZone }: Props) {
  const onDay = items.filter((item) => isOn(item, calendar.date));
  const allDay = onDay.filter((item) => item.event.allDay || item.bar);
  const timed = onDay.filter((item) => !item.event.allDay && !item.bar);
  return (
    <>
      {specialDays.length + allDay.length > 0 && (
        <div className="px-page mt-2.5 flex flex-col gap-1.5">
          {specialDays.map((day) => (
            <SpecialDayLine key={day.id} day={day} className="bg-warning-soft rounded-chip px-3" />
          ))}
          {allDay.map((item) => (
            <AllDayRow key={item.key} item={item} />
          ))}
        </div>
      )}
      <DayTodos todos={calendar.todos} day={calendar.date} today={calendar.today} />
      <HourGrid items={timed} day={calendar.date} timeZone={timeZone} />
    </>
  );
}
