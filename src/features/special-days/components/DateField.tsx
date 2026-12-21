"use client";

import { DateField as UiDateField } from "@/components/ui/DateField";
import { config } from "@/config";
import { copy } from "@/copy";
import type { SpecialDayKind, SpecialDayRepeat } from "@/domain/enums";

import { formatDayWithYear } from "../format";
import { kindStyle } from "./kind-style";

type Props = {
  kind: SpecialDayKind;
  repeat: SpecialDayRepeat;
  value: string;
  onChange: (date: string) => void;
  today: string;
  error?: string;
};

/** The date as a field with the kind's icon, as in the design; the hint says how it repeats. */
export function DateField({ kind, repeat, value, onChange, today, error }: Props) {
  const t = copy.specialDays;
  return (
    <UiDateField
      name="date"
      label={t.date}
      buttonLabel={t.dateLabel}
      icon={kindStyle[kind].icon}
      required
      hint={t.repeatHint[repeat]}
      error={error}
      value={value}
      text={formatDayWithYear(value)}
      onChange={onChange}
      today={today}
      min={config.specialDay.firstDate}
      max={config.specialDay.lastDate}
      yearSelect
    />
  );
}
