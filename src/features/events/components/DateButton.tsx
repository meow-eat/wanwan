"use client";

import { useRef, useState } from "react";

import { CalendarPicker } from "@/components/ui/CalendarPicker";
import { Popover } from "@/components/ui/Popover";
import { config } from "@/config";

import { formatPlainDay } from "../format";

type Props = {
  /** Said by screen readers ("Start date"). */
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Today, so the year is only written for another year. */
  today: string;
  min?: string;
  className?: string;
};

/**
 * The day as the design writes it ("Sat, Dec 19"). A tap opens the app's own calendar right under
 * it. The parent must be `relative`: the calendar is as wide as that parent.
 */
export function DateButton({ label, value, onChange, today, min, className }: Props) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const text = formatPlainDay(value, today);
  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label={`${label}: ${text}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={className}
      >
        {text}
      </button>
      <Popover open={open} onClose={() => setOpen(false)} triggerRef={button} label={label}>
        <CalendarPicker
          value={value}
          today={today}
          min={min ?? config.event.firstDate}
          max={config.event.lastDate}
          onSelect={(date) => {
            onChange(date);
            setOpen(false);
            button.current?.focus();
          }}
        />
      </Popover>
    </>
  );
}
