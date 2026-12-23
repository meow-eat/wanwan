"use client";

import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Card } from "@/components/ui/Card";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { copy } from "@/copy";
import { type RsvpStatus, rsvpStatuses } from "@/domain/enums";
import { api, errorMessage } from "@/lib/api-client";
import { cn } from "@/lib/cn";
import { apiRoutes } from "@/routes";

import type { RsvpView } from "../server/service";
import { RsvpSummary } from "./RsvpSummary";

const t = copy.events.rsvp;

const picked: Record<RsvpStatus, string> = {
  going: "bg-success-soft border-success text-success",
  maybe: "bg-warning-soft border-warning text-warning-text",
  not_going: "bg-danger-soft border-danger text-danger",
};

type Props = { eventId: string; userId: string; initial: RsvpView; repeats: boolean };

export function RsvpCard({ eventId, userId, initial, repeats }: Props) {
  const [view, setView] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function answer(status: RsvpStatus) {
    if (busy) return;
    setBusy(true);
    setError(undefined);
    const result = await api<{ rsvp: RsvpView }>(apiRoutes.rsvp(eventId), "PUT", { status });
    setBusy(false);
    if (result.ok) setView(result.data.rsvp);
    else setError(errorMessage(result.error));
  }

  return (
    <Card className="flex flex-col gap-3 p-3.5">
      <SectionLabel as="h2">{t.title}</SectionLabel>
      <div role="group" aria-label={t.title} className="grid grid-cols-3 gap-2">
        {rsvpStatuses.map((status) => (
          <button
            key={status}
            type="button"
            aria-pressed={view.mine === status}
            // Not `disabled` while sending: that would drop keyboard focus.
            aria-disabled={busy}
            disabled={view.closed}
            onClick={() => answer(status)}
            className={cn(
              "text-body min-h-touch rounded-field border-[1.5px] font-extrabold disabled:opacity-60 aria-disabled:opacity-60",
              view.mine === status ? picked[status] : "border-border-field bg-surface",
            )}
          >
            {t.options[status]}
          </button>
        ))}
      </div>
      {error && <Alert>{error}</Alert>}
      <RsvpSummary members={view.members} userId={userId} />
      {repeats && <p className="text-meta text-text-muted">{t.everyRepeat}</p>}
    </Card>
  );
}
