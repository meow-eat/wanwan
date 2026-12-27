"use client";

import { useState } from "react";

import { Avatar } from "@/components/ui/Avatar";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { Sheet } from "@/components/ui/Sheet";
import { copy } from "@/copy";
import { groupByAnswer, type RsvpGroup } from "@/domain/rsvp";
import { avatarSrc } from "@/features/avatar/avatar-src";

import type { RsvpView } from "../server/service";

const t = copy.events.rsvp;
const order: RsvpGroup[] = ["going", "maybe", "not_going", "no_reply"];
const facesShown = 3;

type Member = RsvpView["members"][number];

function Face({ member }: { member: Member }) {
  return (
    <Avatar
      name={member.nickname}
      seed={member.userId}
      src={avatarSrc(member.userId, member.avatarVersion)}
    />
  );
}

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
              <Face key={member.userId} member={member} />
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
              <ul className="flex flex-col gap-2">
                {groups[key].map((member) => (
                  <li key={member.userId} className="flex items-center gap-3">
                    <Face member={member} />
                    <span className="text-body min-w-0 font-bold break-words">
                      {member.nickname}
                      {member.userId === userId && ` (${copy.groups.you})`}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </Sheet>
    </>
  );
}
