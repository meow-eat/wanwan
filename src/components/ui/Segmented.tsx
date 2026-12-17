"use client";

import { cn } from "@/lib/cn";

type Props<T extends string> = {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

export function Segmented<T extends string>({ label, options, value, onChange }: Props<T>) {
  return (
    <div role="group" aria-label={label} className="rounded-field bg-surface-tint flex gap-1 p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(
            "rounded-chip min-h-touch text-body flex-1 font-extrabold",
            option.value === value ? "bg-surface text-accent" : "text-text-muted",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
