"use client";

import type { LucideIcon } from "lucide-react";

import { DateButton } from "./DateButton";
import { FormField } from "./FormField";
import { iconSize } from "./icon-size";

type Props = {
  name: string;
  label: string;
  /** Said by screen readers on the button ("To-do day"). */
  buttonLabel: string;
  icon: LucideIcon;
  required?: boolean;
  hint?: string;
  error?: string;
  value: string;
  /** The day as written on the button; each screen words its own dates. */
  text: string;
  onChange: (value: string) => void;
  today: string;
  min: string;
  max: string;
  yearSelect?: boolean;
  /**
   * The calendar is as wide as the nearest `relative` parent. By default that is this field; set
   * this when the parent row is `relative` and the calendar should span it (two fields in a row).
   */
  calendarSpansRow?: boolean;
};

const buttonClass =
  "rounded-field border-border-field bg-surface text-field min-h-touch flex w-full items-center gap-2.5 border px-3.5 py-2 text-left";

/** A day as a form field: label, a button with an icon that opens the calendar, hint and error. */
export function DateField(props: Props) {
  const {
    name,
    label,
    buttonLabel,
    icon: Icon,
    required,
    hint,
    error,
    text,
    calendarSpansRow,
  } = props;
  return (
    <FormField name={name} label={label} required={required} hint={hint} error={error}>
      {(control) => (
        <div className={calendarSpansRow ? undefined : "relative"}>
          <DateButton
            id={control.id}
            label={buttonLabel}
            value={props.value}
            text={text}
            onChange={props.onChange}
            today={props.today}
            min={props.min}
            max={props.max}
            yearSelect={props.yearSelect}
            className={buttonClass}
          >
            <Icon size={iconSize.sm} aria-hidden className="text-accent flex-none" />
            <span className="truncate">{text}</span>
          </DateButton>
        </div>
      )}
    </FormField>
  );
}
