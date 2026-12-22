"use client";

import { Plus, X } from "lucide-react";

import { DateButton } from "@/components/ui/DateButton";
import { iconSize } from "@/components/ui/icon-size";
import { copy } from "@/copy";
import type { PlainDate } from "@/domain/plain-date";

import { dayText, rangeText } from "../format";

type Props = {
  dates: PlainDate[];
  onChange: (dates: PlainDate[]) => void;
  today: PlainDate;
  startDate: PlainDate;
  endDate: PlainDate;
};

const chip = "rounded-full min-h-touch text-body flex items-center gap-1.5 px-3.5 font-extrabold";

/** The single days of a task, as removable chips and a button that opens the calendar. */
export function TaskDates({ dates, onChange, today, startDate, endDate }: Props) {
  const t = copy.plans;
  const add = (date: PlainDate) => onChange([...new Set([...dates, date])].sort());
  return (
    <div className="relative">
      <div className="flex flex-wrap gap-2">
        {dates.map((date) => (
          <button
            key={date}
            type="button"
            aria-label={t.removeDate(dayText(date, today))}
            onClick={() => onChange(dates.filter((d) => d !== date))}
            className={`${chip} bg-surface-pink text-accent-strong`}
          >
            {dayText(date, today)}
            <X size={iconSize.xs} aria-hidden />
          </button>
        ))}
        <DateButton
          label={t.addDate}
          value={dates.at(-1) ?? startDate}
          text={t.addDate}
          onChange={add}
          today={today}
          min={startDate}
          max={endDate}
          className={`${chip} border-border-dashed text-text-muted border-[1.5px] border-dashed`}
        >
          <Plus size={iconSize.xs} aria-hidden />
          {t.addDate}
        </DateButton>
      </div>
      <p className="text-text-muted text-meta mt-1.5">
        {t.insidePlan(rangeText(startDate, endDate))}
      </p>
    </div>
  );
}
