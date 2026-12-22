"use client";

import { copy } from "@/copy";
import { cn } from "@/lib/cn";

import { type SourceColor, sourceStyle } from "../sources";

type Props = {
  sources: readonly { key: string; label: string; color: SourceColor }[];
  off: ReadonlySet<string>;
  onToggle: (key: string) => void;
};

/** One chip per colour of the calendar; a chip turned off hides its events (they still exist). */
export function SourceChips({ sources, off, onToggle }: Props) {
  return (
    <div
      role="group"
      aria-label={copy.calendar.sourcesLabel}
      className="px-page mt-1 flex gap-1.5 overflow-x-auto"
    >
      {sources.map((source) => {
        const on = !off.has(source.key);
        return (
          <button
            key={source.key}
            type="button"
            aria-pressed={on}
            onClick={() => onToggle(source.key)}
            // The pill is low, the button around it keeps the touch target.
            className="min-h-touch flex flex-none items-center"
          >
            <span
              className={cn(
                "border-border-field bg-surface text-meta flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-extrabold",
                !on && "text-text-muted bg-bg line-through",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "size-2 rounded-full",
                  on ? sourceStyle[source.color].fill : "bg-border",
                )}
              />
              {source.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
