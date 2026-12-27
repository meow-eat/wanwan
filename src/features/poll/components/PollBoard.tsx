"use client";

import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ConfirmSheet } from "@/components/ui/ConfirmSheet";
import { copy } from "@/copy";
import type { PlainDate } from "@/domain/plain-date";

import { optionLabel } from "../format";
import { usePollActions } from "../hooks/use-poll-actions";
import type { PollBoardView } from "../server/vote-service";
import { PollOptionCard } from "./PollOptionCard";
import { WhoSheet } from "./WhoSheet";

const t = copy.poll;

type Props = {
  eventId: string;
  userId: string;
  initial: PollBoardView;
  viewerZone: string;
  today: PlainDate;
  /** Where saving goes back to, as in the design. */
  groupHref: string;
};

/** The offered dates, with this person's ticks until they are saved. */
export function PollBoard({ eventId, userId, initial, viewerZone, today, groupHref }: Props) {
  const { options, members, closed } = initial;
  const [ticked, setTicked] = useState(
    () => new Set(options.filter((o) => o.mine && !o.past).map((o) => o.id)),
  );
  const [who, setWho] = useState<string | null>(null);
  const [picking, setPicking] = useState<string | null>(null);
  const actions = usePollActions(eventId, groupHref);

  const labels = new Map(options.map((o) => [o.id, optionLabel(o, viewerZone, today)]));
  const among = (ids: string[]) => members.filter((member) => ids.includes(member.userId));
  const most = Math.max(0, ...options.filter((o) => !o.past).map((o) => o.freeIds.length));
  const shown = options.find((o) => o.id === who);
  // A date that has run out since it was chosen takes its sheet with it.
  const chosen = options.find((o) => o.id === picking && !o.past);
  const problem = actions.problem(!!chosen);
  const toggle = (id: string, on: boolean) => {
    const next = new Set(ticked);
    if (on) next.add(id);
    else next.delete(id);
    setTicked(next);
  };
  const saveVotes = () =>
    actions.save(options.filter((o) => !o.past && ticked.has(o.id)).map((o) => o.id));
  const askToPick = (optionId: string) => {
    actions.clear();
    setPicking(optionId);
  };

  return (
    <div className="flex flex-col gap-2.5">
      <p className="text-text-muted text-small">{t.voteHint}</p>
      <ul aria-label={t.offered} className="flex flex-col gap-2.5">
        {options.map((option) => (
          <PollOptionCard
            key={option.id}
            option={option}
            label={labels.get(option.id)!}
            free={among(option.freeIds)}
            leading={!option.past && most > 0 && option.freeIds.length === most}
            ticked={ticked.has(option.id)}
            closed={closed}
            onTick={(on) => toggle(option.id, on)}
            onWho={() => setWho(option.id)}
            onPick={initial.canPick ? () => askToPick(option.id) : undefined}
          />
        ))}
      </ul>
      <p className="text-text-muted text-meta text-center">{t.busyNote}</p>
      {problem && <Alert>{problem}</Alert>}
      {!closed && (
        <Button className="mt-2" onClick={saveVotes} disabled={actions.saving}>
          {t.save}
        </Button>
      )}
      {!closed && !initial.canPick && initial.pickerName && (
        <p className="text-text-muted text-meta text-center">{t.onlyPicker(initial.pickerName)}</p>
      )}
      {shown && (
        <WhoSheet
          title={labels.get(shown.id)!.text}
          userId={userId}
          free={among(shown.freeIds)}
          busy={among(shown.busyIds)}
          onClose={() => setWho(null)}
        />
      )}
      {chosen && (
        <ConfirmSheet
          open
          onClose={() => setPicking(null)}
          onConfirm={() => actions.pick(chosen.id)}
          title={t.pickTitle(labels.get(chosen.id)!.short)}
          body={t.pickBody(chosen.freeIds.length, members.length)}
          confirmLabel={t.pickName(labels.get(chosen.id)!.short)}
          cancelLabel={t.keepVoting}
          busy={actions.picking}
          error={actions.pickError}
        />
      )}
    </div>
  );
}
