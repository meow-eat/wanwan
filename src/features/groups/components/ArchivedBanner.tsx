import { Archive } from "lucide-react";

import { iconSize } from "@/components/ui/icon-size";
import { copy } from "@/copy";

import { RestoreGroupButton } from "./RestoreGroupButton";

type Props = { groupId: string; isOwner: boolean; until: string; daysLeft: number };

/** Shown on top of a deleted group (GroupArchived screen): it can be read, not changed. */
export function ArchivedBanner({ groupId, isOwner, until, daysLeft }: Props) {
  const t = copy.groups;
  return (
    <section className="rounded-card border-border-banner bg-surface-tint px-page mx-page mt-1.5 mb-3 flex flex-col gap-3 border py-3.5">
      <div className="flex items-start gap-3">
        <span className="bg-surface text-accent-strong rounded-field flex size-9 flex-none items-center justify-center">
          <Archive size={iconSize.sm} aria-hidden />
        </span>
        <p className="flex-1">
          <b className="text-card block leading-tight">{t.archivedTitle}</b>
          <span className="text-text-muted text-body mt-0.5 block">
            {t.archivedReadBefore}
            <b className="text-text">{until}</b>
            {t.archivedReadAfter(daysLeft)}
          </span>
        </p>
      </div>
      {isOwner ? (
        <RestoreGroupButton groupId={groupId} variant="primary" />
      ) : (
        <p className="text-text-muted text-small text-center">{t.archivedOwnerOnly}</p>
      )}
    </section>
  );
}
