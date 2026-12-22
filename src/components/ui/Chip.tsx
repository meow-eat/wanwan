import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

const tones = {
  pink: "bg-surface-pink text-accent-strong",
  warning: "bg-warning-soft text-warning-text",
  success: "bg-success-soft text-success",
  muted: "bg-surface-muted text-text-muted",
  plan: "bg-cat-movie-bg text-cat-movie-fg",
} as const;

export type ChipTone = keyof typeof tones;

export function Chip({ children, tone = "pink" }: { children: ReactNode; tone?: ChipTone }) {
  return (
    <span
      className={cn(
        "text-meta inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-extrabold whitespace-nowrap",
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}
