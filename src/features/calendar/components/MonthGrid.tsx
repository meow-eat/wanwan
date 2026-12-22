"use client";

import { Star } from "lucide-react";

import { config } from "@/config";
import { type BarSegment, dayDots, layoutBars, WEEK_DAYS } from "@/domain/calendar";
import type { PlainDate } from "@/domain/plain-date";
import { formatPlainDay } from "@/features/events/format";
import { cn } from "@/lib/cn";

import { dayNumber, weekdayLetter } from "../format";
import { type CalendarItem, isOn } from "../model";
import { sourceOfEvent, sourceStyle } from "../sources";

/** A third bar would push the dots out of the cell, so it becomes a dot instead. */
const MAX_LANES = 2;
/** Where the first bar sits under the day number, and how far apart lanes and dots are, in px. */
const BAR_TOP = 32;
/** A cell is taller in a week with two bars, so its dots stay inside it. */
const CELL_PX = 50;
const TWO_BAR_CELL_PX = 55;
const LANE_STEP = 8;

type Props = {
  days: PlainDate[];
  /** The month shown, "2026-12": other days are faded. */
  month: string;
  today: PlainDate;
  selected: PlainDate;
  items: CalendarItem[];
  specialDates: ReadonlySet<string>;
  onSelect: (day: PlainDate) => void;
};

function Dots({ items }: { items: CalendarItem[] }) {
  const colors = dayDots(
    items.map((item) => sourceOfEvent(item.event)),
    config.calendar.maxDots,
  );
  return (
    <span aria-hidden className="flex justify-center gap-0.5">
      {colors.map((color) => (
        <span key={color} className={cn("size-1.5 rounded-full", sourceStyle[color].fill)} />
      ))}
    </span>
  );
}

function Bar({ segment }: { segment: BarSegment<CalendarItem> }) {
  const { item, start, end, lane, continuesBefore, continuesAfter } = segment;
  return (
    <span
      aria-hidden
      data-testid="event-bar"
      className={cn(
        "pointer-events-none absolute h-1.5",
        sourceStyle[sourceOfEvent(item.event).color].fill,
        !continuesBefore && "ml-0.5 rounded-l-full",
        !continuesAfter && "-translate-x-0.5 rounded-r-full",
      )}
      style={{
        top: BAR_TOP + lane * LANE_STEP,
        left: `${(start / WEEK_DAYS) * 100}%`,
        width: `${((end - start + 1) / WEEK_DAYS) * 100}%`,
      }}
    />
  );
}

function Week({ days, ...props }: Props) {
  const week = { from: days[0]!, to: days[days.length - 1]! };
  const bars = layoutBars(
    props.items.filter((item) => item.bar),
    week,
  );
  const drawn = bars.filter((segment) => segment.lane < MAX_LANES);
  const lanes = Math.max(0, ...drawn.map((segment) => segment.lane + 1));
  const inBars = new Set(drawn.map((segment) => segment.item));
  return (
    <div className="relative grid grid-cols-7">
      {days.map((day) => {
        const onDay = props.items.filter((item) => isOn(item, day));
        return (
          <button
            key={day}
            type="button"
            style={{ height: lanes === MAX_LANES ? TWO_BAR_CELL_PX : CELL_PX }}
            onClick={() => props.onSelect(day)}
            aria-label={formatPlainDay(day, props.today)}
            aria-pressed={day === props.selected}
            aria-current={day === props.today ? "date" : undefined}
            className={cn(
              "rounded-field relative border border-transparent",
              day === props.today && "bg-primary text-on-primary",
              day === props.selected && day !== props.today && "border-primary bg-surface",
            )}
          >
            <span
              className={cn(
                "text-row absolute inset-x-0 top-2.5 leading-5 font-bold",
                !day.startsWith(props.month) && "text-text-muted font-semibold",
              )}
            >
              {dayNumber(day)}
              {props.specialDates.has(day) && (
                <Star aria-hidden className="text-cal-special ml-px inline size-2.5 fill-current" />
              )}
            </span>
            <span className="absolute inset-x-0" style={{ top: BAR_TOP + lanes * LANE_STEP }}>
              <Dots items={onDay.filter((item) => !inBars.has(item))} />
            </span>
          </button>
        );
      })}
      {drawn.map((segment) => (
        <Bar key={segment.item.key} segment={segment} />
      ))}
    </div>
  );
}

/** Whole weeks around the month: dots for events, one bar for a multi-day one, a star for special days. */
export function MonthGrid(props: Props) {
  const weeks = Array.from({ length: props.days.length / WEEK_DAYS }, (_, index) =>
    props.days.slice(index * WEEK_DAYS, (index + 1) * WEEK_DAYS),
  );
  return (
    <div className="mt-0.5 px-4">
      <div
        aria-hidden
        className="text-text-muted text-meta grid grid-cols-7 py-1 text-center font-extrabold"
      >
        {weeks[0]!.map((day) => (
          <span key={day}>{weekdayLetter(day)}</span>
        ))}
      </div>
      {weeks.map((days) => (
        <Week key={days[0]} {...props} days={days} />
      ))}
    </div>
  );
}
