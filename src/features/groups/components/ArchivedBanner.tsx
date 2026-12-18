import { Archive } from "lucide-react";

import { iconSize } from "@/components/ui/icon-size";
import { copy } from "@/copy";

import { RestoreGroupButton } from "./RestoreGroupButton";

type Props = { groupId: string; isOwner: boolean; until: string };

/** Shown on top of a deleted group: it can be read, not changed. */
export function ArchivedBanner({ groupId, isOwner, until }: Props) {
  return (
    <section className="rounded-card border-border bg-surface-soft px-page mx-page mt-3 flex flex-col gap-2.5 border py-3.5">
      <p className="text-body flex items-start gap-2.5 font-bold">
        <Archive size={iconSize.sm} aria-hidden className="mt-0.5 flex-none" />
        <span>
          {isOwner ? copy.groups.archivedBannerOwner(until) : copy.groups.archivedBanner(until)}
        </span>
      </p>
      {isOwner && <RestoreGroupButton groupId={groupId} />}
    </section>
  );
}
