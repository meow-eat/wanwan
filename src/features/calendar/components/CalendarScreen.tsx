"use client";

import { useState } from "react";

import type { PlainDate } from "@/domain/plain-date";
import { AddEventFab } from "@/features/today/components/AddEventFab";
import { useStoredList } from "@/lib/use-stored-list";
import { routes } from "@/routes";

import { viewTitle } from "../format";
import { toItems } from "../model";
import type { Calendar } from "../server/service";
import { sourceChips, sourceOfEvent, SPECIAL_KEY } from "../sources";
import { CalendarHeader } from "./CalendarHeader";
import { DayView } from "./DayView";
import { MonthView } from "./MonthView";
import { SourceChips } from "./SourceChips";
import { WeekView } from "./WeekView";

const views = { day: DayView, week: WeekView, month: MonthView };

type Props = { calendar: Calendar; userId: string; timeZone: string };

/** The three views share the header and the chips; turning a colour off filters here. */
export function CalendarScreen({ calendar, userId, timeZone }: Props) {
  // Per person, so two people on one device do not change each other's calendar.
  const { items: off, toggle } = useStoredList(`wanwan:calendar-off:${userId}`);
  const shown = calendar.events.filter((event) => !off.has(sourceOfEvent(event).key));
  const View = views[calendar.view];
  const { view, date, range, today } = calendar;
  const [selected, setSelected] = useState(date);

  function select(day: PlainDate) {
    setSelected(day);
    // Kept in the address so going back to the month shows the same day, without reading it again.
    window.history.replaceState(null, "", routes.calendar("month", day));
  }

  return (
    <>
      <CalendarHeader
        view={view}
        date={date}
        selected={selected}
        title={viewTitle(view, date, range, today)}
      />
      <SourceChips
        sources={sourceChips(calendar.groups, calendar.events)}
        off={off}
        onToggle={toggle}
      />
      <View
        calendar={calendar}
        items={toItems(shown, timeZone)}
        specialDays={off.has(SPECIAL_KEY) ? [] : calendar.specialDays}
        timeZone={timeZone}
        selected={selected}
        onSelect={select}
      />
      <AddEventFab date={selected} />
    </>
  );
}
