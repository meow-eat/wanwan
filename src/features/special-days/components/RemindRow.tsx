import { Bell } from "lucide-react";

import { Chip } from "@/components/ui/Chip";
import { iconSize } from "@/components/ui/icon-size";
import { copy } from "@/copy";

/** Reminders arrive with notifications (M5); the row is drawn so the form matches the design. */
export function RemindRow() {
  const t = copy.specialDays;
  return (
    <div className="rounded-card border-border bg-surface flex items-center gap-3 border p-3.5">
      <span className="rounded-chip bg-surface-soft text-accent flex size-8 flex-none items-center justify-center">
        <Bell size={iconSize.row} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="text-row block font-bold">{t.remindMe}</span>
        <span className="text-text-muted text-meta block">{t.remindHint}</span>
      </span>
      <Chip>{copy.common.comingSoon}</Chip>
    </div>
  );
}
