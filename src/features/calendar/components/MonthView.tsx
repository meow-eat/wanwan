"use client";

import { useState } from "react";

import { SectionTitle } from "@/components/ui/Card";
import { copy } from "@/copy";
import type { PlainDate } from "@/domain/plain-date";
import { EventRow } from "@/features/events/components/EventRow";
import { formatPlainDay } from "@/features/events/format";
import { routes } from "@/routes";

import { formatDayRange } from "../format";
import { type CalendarItem, daysOf, isOn } from "../model";
import type { Calendar } from "../server/service";
import { sourceOfEvent, sourceStyle } from "../sources";
import { MonthGrid } from "./MonthGrid";
import { SpecialDayLine } from "./SpecialDayLine";

type Props = {
  calendar: Calendar;
  items: CalendarItem[];
  specialDays: Calendar["specialDays"];
  timeZone: string;
};

/** The month grid with the chosen day's events under it. */
export function MonthView({ calendar, items, specialDays, timeZone }: Props) {
  const [selected, setSelected] = useState(calendar.date);
  const onDay = items.filter((item) => isOn(item, selected));
  const special = specialDays.filter((day) => day.date === selected);

  function select(day: PlainDate) {
    setSelected(day);
    // Kept in the address so going back to the month shows the same day, without reading it again.
    window.history.replaceState(null, "", routes.calendar("month", day));
  }

  return (
    <>
      <MonthGrid
        days={daysOf(calendar.range)}
        month={calendar.date.slice(0, 7)}
        today={calendar.today}
        selected={selected}
        items={items}
        specialDates={new Set(specialDays.map((day) => day.date))}
        onSelect={select}
      />
      <section className="px-page" aria-live="polite">
        <SectionTitle tight>
          {copy.calendar.dayTitle(formatPlainDay(selected, calendar.today), onDay.length)}
        </SectionTitle>
        {special.map((day) => (
          <SpecialDayLine key={day.id} day={day} />
        ))}
        {onDay.length === 0 && (
          <p className="text-text-muted text-small">{copy.calendar.noEvents}</p>
        )}
        <ul className="flex flex-col gap-2">
          {onDay.map((item) => (
            <li key={item.key}>
              <EventRow
                event={item.event}
                timeZone={timeZone}
                today={selected}
                bar={sourceStyle[sourceOfEvent(item.event).color].fill}
                when={item.bar ? formatDayRange({ from: item.first, to: item.last }) : undefined}
              />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
