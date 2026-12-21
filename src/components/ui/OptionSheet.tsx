"use client";

import { Check } from "lucide-react";
import type { ReactNode } from "react";

import { copy } from "@/copy";
import { cn } from "@/lib/cn";

import { Button } from "./Button";
import { iconSize } from "./icon-size";
import { Sheet } from "./Sheet";

export type SheetOption = { value: string; label: string; hint?: string };

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  intro?: string;
  /** One choice (round marks) or several (square marks). */
  mode: "radio" | "checkbox";
  name: string;
  options: readonly SheetOption[];
  selected: readonly string[];
  onChange: (value: string) => void;
  /** Extra controls between the list and the note. */
  children?: ReactNode;
  note?: string;
};

/** A bottom sheet that lists choices as rows, as the Repeat, Remind me and Friends see screens do. */
export function OptionSheet(props: Props) {
  const { open, onClose, title, intro, mode, name, options, selected, onChange, children, note } =
    props;
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      {intro && <p className="text-text-muted text-body mb-2">{intro}</p>}
      <div role={mode === "radio" ? "radiogroup" : "group"} aria-label={title}>
        {options.map((option) => {
          const checked = selected.includes(option.value);
          return (
            <label
              key={option.value}
              className="border-divider relative flex min-h-12 cursor-pointer items-center gap-3 py-2 not-first:border-t"
            >
              <input
                type={mode}
                name={name}
                checked={checked}
                onChange={() => onChange(option.value)}
                className="peer sr-only"
              />
              <span className="min-w-0 flex-1">
                <span className="text-row block font-extrabold">{option.label}</span>
                {option.hint && (
                  <span className="text-text-muted text-meta block">{option.hint}</span>
                )}
              </span>
              <span
                aria-hidden
                className={cn(
                  "flex size-6 flex-none items-center justify-center border-2 peer-focus-visible:ring-4 peer-focus-visible:ring-accent",
                  mode === "radio" ? "rounded-full" : "rounded-chip",
                  checked ? "bg-primary-pressed border-primary-pressed" : "border-border-field",
                )}
              >
                {checked &&
                  (mode === "radio" ? (
                    <span className="bg-surface size-2.5 rounded-full" />
                  ) : (
                    <Check size={iconSize.xs} className="text-surface" strokeWidth={3} />
                  ))}
              </span>
            </label>
          );
        })}
      </div>
      {children}
      {note && <p className="text-text-muted text-meta my-3">{note}</p>}
      <div className="mt-3">
        <Button onClick={onClose}>{copy.events.done}</Button>
      </div>
    </Sheet>
  );
}
