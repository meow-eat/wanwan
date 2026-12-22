import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/cn";

import { iconSize } from "./icon-size";

/** The small tinted square that holds a row's icon. `className` sets the colours. */
type Props = {
  icon: LucideIcon;
  className?: string;
  /** The bigger square on a card that stands alone. */
  large?: boolean;
};

export function IconTile({ icon: Icon, className, large }: Props) {
  return (
    <span
      className={cn(
        "flex flex-none items-center justify-center",
        large ? "rounded-icon size-badge" : "rounded-chip size-8",
        className ?? "bg-surface-soft text-accent",
      )}
    >
      <Icon size={iconSize.row} aria-hidden />
    </span>
  );
}
