"use client";

import { DateButton } from "@/components/ui/DateButton";
import { FormField } from "@/components/ui/FormField";
import { Input, Select } from "@/components/ui/Input";
import { OptionSheet } from "@/components/ui/OptionSheet";
import { config } from "@/config";
import { copy } from "@/copy";

import type { EventFormValues } from "../form-values";
import { formatPlainDay, repeatChoices, repeatKey } from "../format";

type Set = <K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) => void;
type SheetProps = { open: boolean; onClose: () => void; values: EventFormValues; set: Set };

const t = copy.events;

const STOPS = [
  ["never", t.repeatEndNever],
  ["until", t.repeatEndUntil],
  ["count", t.repeatEndCount],
] as const;

/** Under the repeat list, once a repeat is picked: when it stops. */
function Stops({ values, set, today }: Pick<SheetProps, "values" | "set"> & { today: string }) {
  return (
    <div className="border-divider mt-1 flex flex-col gap-3 border-t pt-3">
      <label className="flex items-center justify-between gap-3">
        <span className="text-row font-extrabold">{t.stops}</span>
        <Select
          wrapperClassName="min-w-44 flex-1"
          value={values.repeatEnd}
          onChange={(event) => set("repeatEnd", event.target.value as EventFormValues["repeatEnd"])}
        >
          {STOPS.map(([kind, label]) => (
            <option key={kind} value={kind}>
              {label}
            </option>
          ))}
        </Select>
      </label>
      {values.repeatEnd === "until" && (
        <div className="relative flex items-center justify-between gap-3">
          <span className="text-row font-extrabold">{t.repeatUntilDate}</span>
          <DateButton
            label={t.repeatUntilDate}
            value={values.repeatUntil}
            text={formatPlainDay(values.repeatUntil, today)}
            today={today}
            min={values.startDate}
            max={config.event.lastDate}
            onChange={(date) => set("repeatUntil", date)}
            className="bg-surface-muted text-row rounded-chip min-h-touch px-3 font-bold"
          />
        </div>
      )}
      {values.repeatEnd === "count" && (
        <FormField name="repeatCount" label={t.repeatCount}>
          {(control) => (
            <Input
              {...control}
              type="number"
              inputMode="numeric"
              min={2}
              value={values.repeatCount}
              onChange={(event) => set("repeatCount", event.target.value)}
            />
          )}
        </FormField>
      )}
    </div>
  );
}

export function RepeatSheet({ open, onClose, values, set, today }: SheetProps & { today: string }) {
  const choices = repeatChoices(values.startDate);
  const pick = (key: string) => {
    const choice = choices.find((item) => item.key === key);
    if (!choice) return;
    set("repeat", choice.frequency ?? "");
    set("repeatInterval", choice.interval);
  };
  return (
    <OptionSheet
      open={open}
      onClose={onClose}
      title={t.repeat}
      mode="radio"
      name="repeat"
      options={choices.map(({ key, label, hint }) => ({ value: key, label, hint }))}
      selected={[repeatKey(values.repeat, values.repeatInterval)]}
      onChange={pick}
      note={t.repeatSheetNote}
    >
      {values.repeat !== "" && <Stops values={values} set={set} today={today} />}
    </OptionSheet>
  );
}

const NO_REMINDER = "none";

export function RemindSheet({ open, onClose, values, set }: SheetProps) {
  const options = [
    { value: NO_REMINDER, label: t.remindNone },
    ...config.event.reminderMinutes.map((minutes) => ({
      value: String(minutes),
      label: t.reminderOptions[minutes] ?? "",
    })),
  ];
  const toggle = (value: string) => {
    if (value === NO_REMINDER) return set("reminders", []);
    const minutes = Number(value);
    set(
      "reminders",
      values.reminders.includes(minutes)
        ? values.reminders.filter((item) => item !== minutes)
        : [...values.reminders, minutes],
    );
  };
  return (
    <OptionSheet
      open={open}
      onClose={onClose}
      title={t.remind}
      intro={t.remindIntro}
      mode="checkbox"
      name="remind"
      options={options}
      selected={values.reminders.length ? values.reminders.map(String) : [NO_REMINDER]}
      onChange={toggle}
      note={t.remindHint}
    />
  );
}

export function FriendsSeeSheet({ open, onClose, values, set }: SheetProps) {
  return (
    <OptionSheet
      open={open}
      onClose={onClose}
      title={t.friendsSeeTitle}
      intro={t.friendsSeeIntro}
      mode="radio"
      name="friends-see"
      options={[
        { value: "busy", label: t.busy, hint: t.busyHint },
        { value: "nothing", label: t.nothing, hint: t.nothingHint },
      ]}
      selected={[values.hidden ? "nothing" : "busy"]}
      onChange={(value) => set("hidden", value === "nothing")}
    />
  );
}
