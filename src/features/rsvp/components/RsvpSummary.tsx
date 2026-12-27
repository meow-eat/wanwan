"use client";

import { useState } from "react";

import { SectionLabel } from "@/components/ui/SectionLabel";
import { Sheet } from "@/components/ui/Sheet";
import { copy } from "@/copy";
import { groupByAnswer, type RsvpGroup } from "@/domain/rsvp";
import { MemberFace } from "@/features/avatar/components/MemberFace";
import { MemberList } from "@/features/avatar/components/MemberList";

import type { RsvpView } from "../server/service";

const t = copy.events.rsvp;
const order: RsvpGroup[] = ["going", "maybe", "not_going", "no_reply"];
const facesShown = 3;

type Member = RsvpView["members"][number];

/** Faces of who is going and the counts; a tap lists the names under each answer. */
export function RsvpSummary({ members, userId }: { members: Member[]; userId: string }) {
  const [open, setOpen] = useState(false);
  const groups = groupByAnswer(members);
  const answered = order.filter((key) => groups[key].length > 0);
  const summary = answered.map((key) => `${groups[key].length} ${t.counts[key]}`).join(" · ");

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="min-h-touch flex items-center gap-2 text-left"
      >
        {groups.going.length > 0 && (
          // Decoration: their initials are not part of the button's words, and the sheet names everyone.
          <span aria-hidden className="flex flex-none -space-x-2">
            {groups.going.slice(0, facesShown).map((member) => (
              <MemberFace key={member.userId} member={member} />
            ))}
          </span>
        )}
        <span className="text-body text-text-muted">{summary}</span>
        <span className="sr-only">. {t.seeNames}</span>
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={t.sheetTitle}>
        <div className="flex max-h-[60dvh] flex-col gap-4 overflow-y-auto">
          {answered.map((key) => (
            <section key={key} className="flex flex-col gap-2">
              <SectionLabel as="h3">
                {t.groups[key]} · {groups[key].length}
              </SectionLabel>
              <MemberList members={groups[key]} userId={userId} />
            </section>
          ))}
        </div>
      </Sheet>
    </>
  );
}
