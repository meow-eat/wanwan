"use client";

import { useRef, useState } from "react";

import { Popover } from "@/components/ui/Popover";

import { ClockSelect } from "./ClockSelect";

type Props = {
  /** "Start time" or "End time". */
  label: string;
  /** "Starts" or "Ends", the word the hour and minute selects carry. */
  part: string;
  value: string;
  onChange: (value: string) => void;
};

/**
 * A grey pill with the time ("19:00"); a tap opens hour and minute selects right under the row.
 * The parent must be `relative`, as for the date.
 */
export function TimeButton({ label, part, value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label={`${label}: ${value}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex min-h-touch items-center"
      >
        <span className="bg-surface-muted text-row rounded-chip px-3 py-1.5 font-bold">
          {value}
        </span>
      </button>
      <Popover open={open} onClose={() => setOpen(false)} triggerRef={button} label={label}>
        <ClockSelect label={part} value={value} onChange={onChange} />
      </Popover>
    </>
  );
}
