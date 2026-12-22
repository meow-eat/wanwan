"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";

import { iconSize } from "@/components/ui/icon-size";
import { IconLink } from "@/components/ui/IconButton";
import { Segmented } from "@/components/ui/Segmented";
import { copy } from "@/copy";
import { type CalendarView, calendarViews, shiftView } from "@/domain/calendar";
import type { PlainDate } from "@/domain/plain-date";
import { routes } from "@/routes";

type Props = {
  view: CalendarView;
  /** The day of the range shown: the arrows step from it. */
  date: PlainDate;
  /** The day chosen in the month, which another view opens on. */
  selected: PlainDate;
  title: string;
};

/** The arrows around the title, and the switch between Day, Week and Month. */
export function CalendarHeader({ view, date, selected, title }: Props) {
  const router = useRouter();
  const t = copy.calendar;
  return (
    <header className="px-page pt-4">
      <div className="mb-2 flex items-center justify-between gap-2.5">
        <IconLink href={routes.calendar(view, shiftView(view, date, -1))} label={t.previous}>
          <ChevronLeft size={iconSize.md} aria-hidden />
        </IconLink>
        <h1 className="text-heading flex-1 text-center">{title}</h1>
        <IconLink href={routes.calendar(view, shiftView(view, date, 1))} label={t.next}>
          <ChevronRight size={iconSize.md} aria-hidden />
        </IconLink>
      </div>
      <Segmented
        compact
        label={t.viewsLabel}
        options={calendarViews.map((value) => ({ value, label: t.views[value] }))}
        value={view}
        onChange={(next) => router.push(routes.calendar(next, selected))}
      />
    </header>
  );
}
