import type { LucideIcon } from "lucide-react";

import { copy } from "@/copy";

import { Chip } from "./Chip";
import { iconSize } from "./icon-size";

type Props = { icon?: LucideIcon; title: string; hint: string };

/** A row the design draws but whose feature comes later: the same look, with a "Coming soon" chip. */
export function ComingSoonRow({ icon: Icon, title, hint }: Props) {
  return (
    <div className="rounded-card border-border bg-surface flex items-center gap-3 border p-3.5">
      {Icon && (
        <span className="rounded-chip bg-surface-soft text-accent flex size-8 flex-none items-center justify-center">
          <Icon size={iconSize.row} aria-hidden />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="text-row block font-bold">{title}</span>
        <span className="text-text-muted text-meta block">{hint}</span>
      </span>
      <Chip>{copy.common.comingSoon}</Chip>
    </div>
  );
}
