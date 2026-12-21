"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";

import { copy } from "@/copy";
import {
  daysInMonth,
  formatPlainDate,
  isoWeekday,
  monthIndex,
  monthIndexParts,
  type PlainDate,
} from "@/domain/plain-date";
import { cn } from "@/lib/cn";

import { iconSize } from "./icon-size";
import { MonthYearSelects } from "./MonthYearSelects";

type Props = {
  value: PlainDate;
  onSelect: (date: PlainDate) => void;
  today: PlainDate;
  /** Days outside min and max are shown but cannot be picked. */
  min: PlainDate;
  max: PlainDate;
  /** Month and year as lists, for a date many years away such as a birthday. */
  yearSelect?: boolean;
};

const LOCALE = "en-US";
const DAYS_IN_WEEK = 7;
/** Any Monday: the header takes its seven weekday letters from this week. */
const SOME_MONDAY = "2024-01-01";

const utc = (date: PlainDate) => new Date(`${date}T00:00:00Z`);
const weekdayLetters = Array.from({ length: DAYS_IN_WEEK }, (_, i) =>
  new Intl.DateTimeFormat(LOCALE, { timeZone: "UTC", weekday: "narrow" }).format(
    new Date(utc(SOME_MONDAY).getTime() + i * 86_400_000),
  ),
);
const monthTitle = (year: number, month: number) =>
  new Intl.DateTimeFormat(LOCALE, { timeZone: "UTC", month: "long", year: "numeric" }).format(
    new Date(Date.UTC(year, month - 1, 1)),
  );
const dayName = (date: PlainDate) =>
  new Intl.DateTimeFormat(LOCALE, {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(utc(date));

const stepClass =
  "rounded-icon bg-surface-soft text-accent size-touch flex flex-none items-center justify-center disabled:opacity-40";

/** A month grid in the app's own look: soft round days, the picked one in the main colour. */
export function CalendarPicker({ value, onSelect, today, min, max, yearSelect }: Props) {
  const [shown, setShown] = useState(monthIndex(value || today));
  const { year, month } = monthIndexParts(shown);
  const firstDate = formatPlainDate(year, month, 1);
  const blanks = isoWeekday(firstDate) - 1;
  const days = Array.from({ length: daysInMonth(year, month) }, (_, i) =>
    formatPlainDate(year, month, i + 1),
  );
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          aria-label={copy.events.prevMonth}
          disabled={shown <= monthIndex(min)}
          onClick={() => setShown(shown - 1)}
          className={stepClass}
        >
          <ChevronLeft size={iconSize.md} aria-hidden />
        </button>
        {yearSelect ? (
          <MonthYearSelects shown={shown} onChange={setShown} min={min} max={max} locale={LOCALE} />
        ) : (
          <p aria-live="polite" className="text-card font-heading">
            {monthTitle(year, month)}
          </p>
        )}
        <button
          type="button"
          aria-label={copy.events.nextMonth}
          disabled={shown >= monthIndex(max)}
          onClick={() => setShown(shown + 1)}
          className={stepClass}
        >
          <ChevronRight size={iconSize.md} aria-hidden />
        </button>
      </div>
      <div className="grid grid-cols-7 justify-items-center">
        {weekdayLetters.map((letter, i) => (
          <span key={i} aria-hidden className="text-text-muted text-meta py-1 font-extrabold">
            {letter}
          </span>
        ))}
        {Array.from({ length: blanks }, (_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {days.map((date) => {
          const picked = date === value;
          return (
            <button
              key={date}
              type="button"
              aria-label={dayName(date)}
              aria-pressed={picked}
              aria-current={date === today ? "date" : undefined}
              disabled={date < min || date > max}
              onClick={() => onSelect(date)}
              className={cn(
                "text-body size-touch rounded-full border-2 font-bold disabled:opacity-30",
                picked
                  ? "bg-primary text-on-primary border-transparent"
                  : date === today
                    ? "border-accent text-accent"
                    : "text-text active:bg-surface-soft border-transparent",
              )}
            >
              {Number(date.slice(-2))}
            </button>
          );
        })}
      </div>
    </div>
  );
}
