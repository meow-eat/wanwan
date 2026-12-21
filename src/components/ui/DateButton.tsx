"use client";

import { type ReactNode, useRef, useState } from "react";

import { CalendarPicker } from "./CalendarPicker";
import { Popover } from "./Popover";

type Props = {
  /** Said by screen readers ("Start date"). */
  label: string;
  /** Lets a `<label htmlFor>` point at the button. */
  id?: string;
  value: string;
  /** The day as written on the button; each screen words its own dates. */
  text: string;
  onChange: (value: string) => void;
  today: string;
  min: string;
  max: string;
  /** Lets a person jump to a year, for a date far back such as a birthday. */
  yearSelect?: boolean;
  className?: string;
  children?: ReactNode;
};

/**
 * A day as a button. A tap opens the app's own calendar right under
 * it. The parent must be `relative`: the calendar is as wide as that parent.
 */
export function DateButton(props: Props) {
  const { label, id, value, text, onChange, today, min, max, yearSelect, className, children } =
    props;
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={button}
        id={id}
        type="button"
        aria-label={`${label}: ${text}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={className}
      >
        {children ?? text}
      </button>
      <Popover open={open} onClose={() => setOpen(false)} triggerRef={button} label={label}>
        <CalendarPicker
          value={value}
          today={today}
          min={min}
          max={max}
          yearSelect={yearSelect}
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
