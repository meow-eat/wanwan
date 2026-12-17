"use client";

import { cn } from "@/lib/cn";

type Props = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
};

export function Switch({ checked, onChange, label, disabled }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="h-touch flex w-switch-width flex-none items-center"
    >
      <span
        className={cn(
          "relative block h-switch-height w-full rounded-full",
          checked ? "bg-accent" : "bg-border-dashed",
        )}
      >
        <span
          className={cn(
            "bg-surface absolute top-switch-gap size-switch-knob rounded-full transition-[left]",
            checked
              ? "left-[calc(var(--spacing-switch-width)-var(--spacing-switch-knob)-var(--spacing-switch-gap))]"
              : "left-switch-gap",
          )}
        />
      </span>
    </button>
  );
}
