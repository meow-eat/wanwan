import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

const tones = {
  info: "bg-info-soft text-info-text",
  warning: "bg-warning-soft text-warning-text",
} as const;

/** A quiet note that reassures rather than warns; Alert is for errors. */
export function Callout({
  children,
  tone = "info",
  compact = false,
}: {
  children: ReactNode;
  tone?: keyof typeof tones;
  /** One small line, as the edit-event banner is drawn. */
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-field font-bold",
        compact ? "text-meta px-3 py-1.5" : "text-body px-3 py-2.5",
        tones[tone],
      )}
    >
      {children}
    </div>
  );
}
