import { layoutBars } from "@/domain/calendar";

import { type CalendarItem, daysOf, isOn } from "../model";
import type { Calendar } from "../server/service";
import { WeekDay } from "./WeekDay";

type Props = {
  calendar: Calendar;
  items: CalendarItem[];
  specialDays: Calendar["specialDays"];
  timeZone: string;
};

/** Seven rows, Monday first. A multi-day event is one rail running down its rows. */
export function WeekView({ calendar, items, specialDays, timeZone }: Props) {
  const bars = layoutBars(
    items.filter((item) => item.bar),
    calendar.range,
  );
  return (
    <div className="px-page mt-2">
      <ul className="rounded-card border-border bg-surface divide-divider divide-y overflow-hidden border">
        {daysOf(calendar.range).map((day, column) => (
          <WeekDay
            key={day}
            day={day}
            column={column}
            today={calendar.today}
            timeZone={timeZone}
            items={items.filter((item) => !item.bar && isOn(item, day))}
            bars={bars.filter((bar) => bar.start <= column && bar.end >= column)}
            specialDays={specialDays.filter((special) => special.date === day)}
            todos={calendar.todoCounts.find((count) => count.date === day)}
          />
        ))}
      </ul>
    </div>
  );
}
