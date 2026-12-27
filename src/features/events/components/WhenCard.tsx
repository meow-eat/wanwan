import type { ReactNode } from "react";

import { DateButton } from "@/components/ui/DateButton";
import { FieldError } from "@/components/ui/FieldError";
import { GroupLabel } from "@/components/ui/GroupLabel";
import { config } from "@/config";
import { copy } from "@/copy";
import { addPlainDays, daysBetween } from "@/domain/plain-date";
import { type ApiError, fieldMessage } from "@/lib/api-client";

import type { WhenValues } from "../form-values";
import { formatPlainDay } from "../format";
import { TimeButton } from "./TimeButton";

type Props = {
  values: WhenValues;
  onChange: (change: Partial<WhenValues>) => void;
  error: ApiError | null;
  today: string;
  /** What sits beside the heading: the way into "Find a date". */
  aside?: ReactNode;
  /** The first day that can be picked, where an earlier one makes no sense. */
  minDate?: string;
};

const dateClass = "text-row min-h-touch flex-1 text-left font-bold whitespace-nowrap";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="border-divider relative flex min-h-12 items-center gap-2 px-3.5 not-first:border-t">
      <span className="text-text-muted text-meta mr-2 w-11 flex-none font-extrabold tracking-wide uppercase">
        {label}
      </span>
      {children}
    </div>
  );
}

/** The end is never before the start, so a start moved late takes a short end along with it. */
function endTimeAfter(start: string, end: string) {
  return end < start ? start : end;
}

/** The design's When card: a Starts row and an Ends row, each a day and (unless all day) a time. */
export function WhenCard({
  values,
  onChange,
  error,
  today,
  aside,
  minDate = config.event.firstDate,
}: Props) {
  const t = copy.events;
  const days = daysBetween(values.startDate, values.endDate) + 1;
  const sameDay = days <= 1;
  const message =
    fieldMessage(error, "endDate") ??
    fieldMessage(error, "endTime") ??
    fieldMessage(error, "startTime") ??
    fieldMessage(error, "startDate");
  return (
    <div role="group" aria-labelledby="when-label">
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <GroupLabel id="when-label">{t.when}</GroupLabel>
        {aside}
      </div>
      <div className="rounded-card border-border bg-surface border">
        <Row label={t.start}>
          <DateButton
            label={t.startDateLabel}
            value={values.startDate}
            text={formatPlainDay(values.startDate, today)}
            today={today}
            min={minDate}
            max={config.event.lastDate}
            className={dateClass}
            onChange={(startDate) => {
              // The event keeps its length while the start moves.
              onChange({ startDate, endDate: addPlainDays(startDate, Math.max(0, days - 1)) });
            }}
          />
          {values.timed && (
            <TimeButton
              label={t.startTimeLabel}
              part={t.start}
              value={values.startTime}
              onChange={(startTime) => {
                const endTime = sameDay ? endTimeAfter(startTime, values.endTime) : values.endTime;
                onChange({ startTime, endTime });
              }}
            />
          )}
        </Row>
        <Row label={t.end}>
          <DateButton
            label={t.endDateLabel}
            value={values.endDate}
            text={formatPlainDay(values.endDate, today)}
            today={today}
            max={config.event.lastDate}
            min={values.startDate}
            className={dateClass}
            onChange={(endDate) => onChange({ endDate })}
          />
          {days > 1 && (
            <span className="bg-success-soft text-success text-meta rounded-full px-2 py-1 font-extrabold whitespace-nowrap">
              {t.days(days)}
            </span>
          )}
          {values.timed && (
            <TimeButton
              label={t.endTimeLabel}
              part={t.end}
              value={values.endTime}
              onChange={(endTime) => onChange({ endTime })}
            />
          )}
        </Row>
      </div>
      <FieldError message={message} className="mt-1.5" />
    </div>
  );
}
