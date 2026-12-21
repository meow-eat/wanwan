import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/cn";

import { iconSize } from "./icon-size";

type Props = {
  icon: LucideIcon;
  /** What the chip says now ("Repeat", or "Every month" once set). */
  label: string;
  on: boolean;
  onClick: () => void;
  /** The name of the setting, said before the value when it is on ("Repeat: Every month"). */
  name?: string;
  /** The chip opens a sheet instead of flipping at once. */
  opensSheet?: boolean;
};

/** One of the "Add more" chips: white and quiet while the setting is off, pink once it is on. */
export function ToggleChip({ icon: Icon, label, on, onClick, name, opensSheet }: Props) {
  return (
    <span className="flex min-h-touch items-center">
      <button
        type="button"
        onClick={onClick}
        aria-label={on && name ? `${name}: ${label}` : undefined}
        aria-pressed={opensSheet ? undefined : on}
        aria-haspopup={opensSheet ? "dialog" : undefined}
        className={cn(
          "text-body flex items-center gap-1.5 rounded-full border-[1.5px] px-3.5 py-2 font-extrabold whitespace-nowrap",
          on
            ? "bg-surface-pink border-primary-pressed text-accent-strong"
            : "bg-surface border-border-field text-text-muted",
        )}
      >
        <Icon size={iconSize.sm} aria-hidden />
        {label}
      </button>
    </span>
  );
}
