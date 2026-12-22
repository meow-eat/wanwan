"use client";

import { CalendarDays, CircleAlert } from "lucide-react";

import { DateField } from "@/components/ui/DateField";
import { iconSize } from "@/components/ui/icon-size";
import { config } from "@/config";
import { copy } from "@/copy";
import type { PlainDate } from "@/domain/plain-date";
import { formatPlainMonthDay } from "@/features/events/format";
import { type ApiError, fieldMessage } from "@/lib/api-client";

import type { PlanDraft } from "./draft";

type Props = {
  draft: PlanDraft;
  today: PlainDate;
  set: (changes: Partial<PlanDraft>) => void;
  error: ApiError | null;
  /** How many to-dos the plan would make. */
  estimate: number;
};

function Estimate({ count }: { count: number }) {
  const max = config.plan.maxTodos.toLocaleString("en-US");
  const text = count.toLocaleString("en-US");
  if (count <= config.plan.maxTodos) {
    return <p className="text-text-muted text-meta">{copy.plans.estimate(max, text)}</p>;
  }
  return (
    <p role="alert" className="text-danger text-meta flex items-start gap-1.5 font-bold">
      <CircleAlert size={iconSize.xs} aria-hidden className="mt-px flex-none" />
      {copy.plans.over(text, max)}
    </p>
  );
}

export function EditorDates({ draft, today, set, error, estimate }: Props) {
  const t = copy.plans;
  // Both fields are written the same way: with the year as soon as either is not in this one.
  const withYear = [draft.startDate, draft.endDate].some(
    (date) => date.slice(0, 4) !== today.slice(0, 4),
  );
  const text = (date: PlainDate) => formatPlainMonthDay(date, withYear);
  const shared = {
    icon: CalendarDays,
    required: true,
    today,
    min: config.todo.firstDate,
    max: config.todo.lastDate,
    calendarSpansRow: true,
  };
  return (
    <div className="flex flex-col gap-1.5">
      <div className="relative grid grid-cols-2 gap-3">
        <DateField
          {...shared}
          name="startDate"
          label={t.start}
          buttonLabel={t.startLabel}
          error={fieldMessage(error, "startDate")}
          value={draft.startDate}
          text={text(draft.startDate)}
          onChange={(startDate) => set({ startDate })}
        />
        <DateField
          {...shared}
          name="endDate"
          label={t.end}
          buttonLabel={t.endLabel}
          error={fieldMessage(error, "endDate")}
          value={draft.endDate}
          text={text(draft.endDate)}
          onChange={(endDate) => set({ endDate })}
        />
      </div>
      <Estimate count={estimate} />
    </div>
  );
}
