"use client";

import { Sun } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/FieldError";
import { Sheet } from "@/components/ui/Sheet";
import { ToggleChip } from "@/components/ui/ToggleChip";
import { copy } from "@/copy";
import { toEventTime } from "@/domain/event-time";
import { pollDraftError } from "@/domain/poll";
import { WhenCard } from "@/features/events/components/WhenCard";
import { blankWhen, whenBody, type WhenValues } from "@/features/events/form-values";

type Props = {
  /** The dates already on the list. */
  taken: WhenValues[];
  /** The zone the times are typed in. */
  tz: string;
  /** The day the picker starts on. */
  from: string;
  today: string;
  onAdd: (option: WhenValues) => void;
  onClose: () => void;
};

/** One date to offer, picked with the same card as the time of an event. */
export function AddDateSheet({ taken, tz, from, today, onAdd, onClose }: Props) {
  const [draft, setDraft] = useState(() => blankWhen(from));
  const patch = (change: Partial<WhenValues>) => setDraft((current) => ({ ...current, ...change }));
  // Said here, not after "Start the vote". The server checks again with its own clock.
  const timeOf = (when: WhenValues) => toEventTime({ ...whenBody(when), tz });
  const problem = pollDraftError(timeOf(draft), taken.map(timeOf), new Date(), today);
  return (
    <Sheet open onClose={onClose} title={copy.poll.addDate}>
      <div className="flex flex-col gap-3">
        <WhenCard values={draft} onChange={patch} error={null} today={today} minDate={today} />
        <ToggleChip
          icon={Sun}
          label={copy.events.allDay}
          on={!draft.timed}
          onClick={() => patch({ timed: !draft.timed })}
        />
        <FieldError message={problem ? copy.poll.cannotAdd[problem] : undefined} />
        <Button onClick={() => onAdd(draft)} disabled={!!problem}>
          {copy.poll.add}
        </Button>
      </div>
    </Sheet>
  );
}
