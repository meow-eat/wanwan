"use client";

import { cn } from "@/lib/cn";

type Props = {
  label: string;
  /** Seven of each, Monday first. */
  letters: readonly string[];
  names: readonly string[];
  /** ISO weekdays, 1 = Monday to 7 = Sunday. */
  value: readonly number[];
  onChange: (value: number[]) => void;
};

/** Seven day buttons, each on or off. The last one on stays on: no days would mean nothing. */
export function WeekdayToggles({ label, letters, names, value, onChange }: Props) {
  function toggle(day: number) {
    const next = value.includes(day) ? value.filter((d) => d !== day) : [...value, day];
    if (next.length > 0) onChange(next.sort((a, b) => a - b));
  }
  return (
    <div role="group" aria-label={label} className="grid grid-cols-7 gap-1.5">
      {letters.map((letter, index) => {
        const on = value.includes(index + 1);
        return (
          <button
            key={names[index]}
            type="button"
            aria-label={names[index]}
            aria-pressed={on}
            onClick={() => toggle(index + 1)}
            className={cn(
              "rounded-chip min-h-touch text-body border font-extrabold",
              on
                ? "bg-primary border-primary-pressed text-on-primary"
                : "bg-surface border-border-field text-text",
            )}
          >
            {letter}
          </button>
        );
      })}
    </div>
  );
}
