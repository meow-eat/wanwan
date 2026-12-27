"use client";

import { X } from "lucide-react";
import { useState } from "react";

import { AddRow } from "@/components/ui/AddRow";
import { FieldError } from "@/components/ui/FieldError";
import { GroupLabel } from "@/components/ui/GroupLabel";
import { iconSize } from "@/components/ui/icon-size";
import { IconButton } from "@/components/ui/IconButton";
import { config } from "@/config";
import { copy } from "@/copy";
import { addPlainDays } from "@/domain/plain-date";
import type { WhenValues } from "@/features/events/form-values";

import { pollDateLabel } from "../format";
import { AddDateSheet } from "./AddDateSheet";
import { PollDateTile } from "./PollDateTile";

type Props = {
  options: WhenValues[];
  onChange: (options: WhenValues[]) => void;
  message?: string;
  today: string;
  /** The zone the times are typed in. */
  tz: string;
};

const labelOf = (option: WhenValues, today: string) =>
  pollDateLabel(
    {
      startDate: option.startDate,
      endDate: option.endDate,
      startTime: option.timed ? option.startTime : null,
      endTime: option.timed ? option.endTime : null,
    },
    today,
  );

/** The dates a vote offers, soonest as added, with the way to add one more. */
export function PollDates({ options, onChange, message, today, tz }: Props) {
  const [adding, setAdding] = useState(false);
  const t = copy.poll;
  // Never today: the default clock may be over already, and the sheet would open on an error.
  const tomorrow = addPlainDays(today, 1);
  const latest = options
    .map((option) => option.endDate)
    .sort()
    .at(-1);
  return (
    <div role="group" aria-labelledby="poll-dates" className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <GroupLabel id="poll-dates">{t.dates}</GroupLabel>
        <p className="text-text-muted text-small font-bold">{t.count(options.length)}</p>
      </div>
      {options.map((option, index) => {
        const label = labelOf(option, today);
        return (
          // The same date can be added twice (the server refuses it), so the place is the key.
          <div
            key={index}
            className="rounded-field border-border bg-surface flex items-center gap-3 border py-2 pr-1.5 pl-3"
          >
            <PollDateTile weekday={label.weekday} day={label.day} />
            <span className="text-body min-w-0 flex-1 font-bold">{label.text}</span>
            <IconButton
              variant="plain"
              label={t.remove(label.text)}
              onClick={() => onChange(options.filter((_, at) => at !== index))}
            >
              <X size={iconSize.sm} aria-hidden />
            </IconButton>
          </div>
        );
      })}
      {options.length < config.poll.maxOptions && (
        <AddRow variant="slim" onClick={() => setAdding(true)}>
          {t.addDate}
        </AddRow>
      )}
      <FieldError message={message} />
      <p className="text-text-muted text-small">{t.hint}</p>
      {adding && (
        <AddDateSheet
          taken={options}
          tz={tz}
          from={latest && latest >= tomorrow ? addPlainDays(latest, 1) : tomorrow}
          today={today}
          onClose={() => setAdding(false)}
          onAdd={(option) => {
            onChange([...options, option]);
            setAdding(false);
          }}
        />
      )}
    </div>
  );
}
