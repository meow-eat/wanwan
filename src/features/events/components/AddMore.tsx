"use client";

import { Bell, Eye, EyeOff, Repeat, Sun } from "lucide-react";
import { useState } from "react";

import { ToggleChip } from "@/components/ui/ToggleChip";
import { copy } from "@/copy";

import type { EventFormValues } from "../form-values";
import { repeatChoices, repeatKey } from "../format";
import { FriendsSeeSheet, RemindSheet, RepeatSheet } from "./AddMoreSheets";

type Props = {
  values: EventFormValues;
  set: <K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) => void;
  today: string;
  /** Only the creator hides an event from friends. */
  canHide: boolean;
};

type Sheet = "repeat" | "remind" | "friends" | null;

const t = copy.events;

function remindLabel(minutes: number[]) {
  if (minutes.length === 0) return t.remind;
  if (minutes.length === 1) return t.reminderOptions[minutes[0]!] ?? t.remind;
  return t.remindCount(minutes.length);
}

/** The "Add more" chips: All day flips at once, the others open a sheet and then show their value. */
export function AddMore({ values, set, today, canHide }: Props) {
  const [sheet, setSheet] = useState<Sheet>(null);
  const close = () => setSheet(null);
  const repeating = values.repeat !== "";
  const repeatLabel =
    repeatChoices(values.startDate).find(
      (choice) => choice.key === repeatKey(values.repeat, values.repeatInterval),
    )?.label ?? t.repeat;
  return (
    <fieldset>
      <legend className="text-text-muted text-meta mb-1 font-extrabold tracking-wide uppercase">
        {t.addMore}
      </legend>
      <div className="flex flex-wrap gap-x-2">
        <ToggleChip
          icon={Sun}
          label={t.allDay}
          on={!values.timed}
          onClick={() => set("timed", !values.timed)}
        />
        <ToggleChip
          icon={Repeat}
          label={repeating ? repeatLabel : t.repeat}
          name={t.repeat}
          on={repeating}
          opensSheet
          onClick={() => setSheet("repeat")}
        />
        <ToggleChip
          icon={Bell}
          label={remindLabel(values.reminders)}
          name={t.remind}
          on={values.reminders.length > 0}
          opensSheet
          onClick={() => setSheet("remind")}
        />
        {canHide && (
          <ToggleChip
            icon={values.hidden ? EyeOff : Eye}
            label={t.friendsSee(values.hidden ? t.nothing : t.busy)}
            on={values.hidden}
            opensSheet
            onClick={() => setSheet("friends")}
          />
        )}
      </div>
      <RepeatSheet
        open={sheet === "repeat"}
        onClose={close}
        values={values}
        set={set}
        today={today}
      />
      <RemindSheet open={sheet === "remind"} onClose={close} values={values} set={set} />
      <FriendsSeeSheet open={sheet === "friends"} onClose={close} values={values} set={set} />
    </fieldset>
  );
}
