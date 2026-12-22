"use client";

import { cn } from "@/lib/cn";

type Props<T extends string> = {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  /** The lower switch of the calendar screens. */
  compact?: boolean;
};

export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  compact,
}: Props<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("rounded-field bg-surface-tint flex gap-1", compact ? "p-[3px]" : "p-1")}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(
            "rounded-chip flex-1 font-extrabold",
            // Low to look at; the pseudo element keeps the touch target.
            compact
              ? "text-small relative h-[34px] after:absolute after:inset-x-0 after:-inset-y-[5px]"
              : "min-h-touch text-body",
            option.value === value ? "bg-surface text-accent" : "text-text",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
