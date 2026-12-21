import type { ReactNode } from "react";

import { DateButton } from "@/components/ui/DateButton";
import { config } from "@/config";
import { copy } from "@/copy";
import { addPlainDays, daysBetween } from "@/domain/plain-date";
import { type ApiError, fieldMessage } from "@/lib/api-client";

import type { EventFormValues } from "../form-values";
import { formatPlainDay } from "../format";
import { TimeButton } from "./TimeButton";

type Props = {
  values: EventFormValues;
  set: <K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) => void;
  error: ApiError | null;
  today: string;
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
export function WhenCard({ values, set, error, today }: Props) {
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
        <p
          id="when-label"
          className="text-text-muted text-meta font-extrabold tracking-wide uppercase"
        >
          {t.when}
          <span aria-hidden className="text-danger ml-0.5">
            *
          </span>
        </p>
        {/* The date poll is a later milestone: shown so the design reads whole, but it does nothing. */}
        <p aria-disabled className="text-text-faint text-small font-extrabold">
          {t.findDate} · {copy.common.comingSoon}
        </p>
      </div>
      <div className="rounded-card border-border bg-surface border">
        <Row label={t.start}>
          <DateButton
            label={t.startDateLabel}
            value={values.startDate}
            text={formatPlainDay(values.startDate, today)}
            today={today}
            min={config.event.firstDate}
            max={config.event.lastDate}
            className={dateClass}
            onChange={(startDate) => {
              set("startDate", startDate);
              // The event keeps its length while the start moves.
              set("endDate", addPlainDays(startDate, Math.max(0, days - 1)));
            }}
          />
          {values.timed && (
            <TimeButton
              label={t.startTimeLabel}
              part={t.start}
              value={values.startTime}
              onChange={(startTime) => {
                set("startTime", startTime);
                if (sameDay) set("endTime", endTimeAfter(startTime, values.endTime));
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
            onChange={(endDate) => set("endDate", endDate)}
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
              onChange={(endTime) => set("endTime", endTime)}
            />
          )}
        </Row>
      </div>
      {message && (
        <p role="alert" className="text-danger text-small mt-1.5 font-bold">
          {message}
        </p>
      )}
    </div>
  );
}
