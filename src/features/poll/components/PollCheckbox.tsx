import { Check } from "lucide-react";

import { iconSize } from "@/components/ui/icon-size";

/** The big square tick of the vote page, on a native checkbox. */
export function PollCheckbox({
  checked,
  label,
  disabled,
  onChange,
}: {
  checked: boolean;
  label: string;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="size-touch flex flex-none cursor-pointer items-center justify-center">
      <input
        type="checkbox"
        aria-label={label}
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className="rounded-chip border-border-dashed bg-surface text-on-primary peer-checked:border-accent peer-checked:bg-primary peer-focus-visible:outline-accent flex size-8 items-center justify-center border-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-disabled:opacity-60"
      >
        {checked && <Check size={iconSize.sm} strokeWidth={3} />}
      </span>
    </label>
  );
}
