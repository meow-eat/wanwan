import { Check } from "lucide-react";

import { iconSize } from "@/components/ui/icon-size";
import { cn } from "@/lib/cn";

type Props = { checked: boolean; label: string; onToggle: () => void };

/** A round-cornered tick box. The box is small, the button around it is a full touch target. */
export function TodoCheck({ checked, label, onToggle }: Props) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className="-mx-2.5 flex size-11 flex-none items-center justify-center"
    >
      <span
        className={cn(
          "flex size-6 items-center justify-center rounded-lg border-2",
          checked ? "border-primary bg-primary text-on-primary" : "border-border-dashed bg-surface",
        )}
      >
        {checked && <Check size={iconSize.xs} strokeWidth={3.2} aria-hidden />}
      </span>
    </button>
  );
}
