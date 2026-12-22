"use client";

import { copy } from "@/copy";
import {
  formatPlainDate,
  monthIndex,
  monthIndexParts,
  type PlainDate,
  plainDateParts,
} from "@/domain/plain-date";

import { Select } from "./Input";

type Props = {
  /** The month shown, as a month index (see `monthIndex`). */
  shown: number;
  onChange: (shown: number) => void;
  min: PlainDate;
  max: PlainDate;
  locale: string;
};

const selectClass = "text-card font-heading min-h-touch py-1";
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

/** A month list and a year list, for a date far from today such as a birthday. */
export function MonthYearSelects({ shown, onChange, min, max, locale }: Props) {
  const { year, month } = monthIndexParts(shown);
  const [first, last] = [monthIndex(min), monthIndex(max)];
  const firstYear = plainDateParts(min).year;
  const years = Array.from(
    { length: plainDateParts(max).year - firstYear + 1 },
    (_, i) => firstYear + i,
  );
  const monthName = (m: number) =>
    new Intl.DateTimeFormat(locale, { timeZone: "UTC", month: "long" }).format(
      new Date(Date.UTC(2000, m - 1, 1)),
    );
  const indexOf = (y: number, m: number) => monthIndex(formatPlainDate(y, m, 1));
  // A year can start or end part way through, so the list is cut rather than the pick refused.
  const clamp = (index: number) => Math.min(Math.max(index, first), last);
  return (
    <div className="flex items-center gap-2">
      <Select
        aria-label={copy.events.month}
        value={month}
        onChange={(event) => onChange(clamp(indexOf(year, Number(event.target.value))))}
        className={selectClass}
      >
        {MONTHS.map((m) => (
          <option key={m} value={m} disabled={indexOf(year, m) < first || indexOf(year, m) > last}>
            {monthName(m)}
          </option>
        ))}
      </Select>
      <Select
        aria-label={copy.events.year}
        value={year}
        onChange={(event) => onChange(clamp(indexOf(Number(event.target.value), month)))}
        className={selectClass}
      >
        {years.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </Select>
    </div>
  );
}
