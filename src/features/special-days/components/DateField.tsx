"use client";

import { DateButton } from "@/components/ui/DateButton";
import { FormField } from "@/components/ui/FormField";
import { iconSize } from "@/components/ui/icon-size";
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
  const Icon = kindStyle[kind].icon;
  return (
    <FormField name="date" label={t.date} required hint={t.repeatHint[repeat]} error={error}>
      {(control) => (
        <div className="relative">
          <Icon
            size={iconSize.sm}
            aria-hidden
            className="text-accent pointer-events-none absolute top-1/2 left-4 -translate-y-1/2"
          />
          <DateButton
            id={control.id}
            label={t.dateLabel}
            value={value}
            text={formatDayWithYear(value)}
            onChange={onChange}
            today={today}
            min={config.specialDay.firstDate}
            max={config.specialDay.lastDate}
            yearSelect
            className="rounded-field border-border-field bg-surface text-field min-h-touch w-full border py-2 pr-4 pl-11 text-left"
          />
        </div>
      )}
    </FormField>
  );
}
