import type { ButtonHTMLAttributes } from "react";

import { cn } from "@/lib/cn";

const variants = {
  primary: ["bg-primary text-on-primary active:bg-primary-pressed", "py-button-y text-card"],
  secondary: ["bg-surface border border-border text-text", "py-3.5 text-row"],
  soft: ["bg-surface-tint text-on-primary rounded-field!", "py-2.5 text-body"],
  danger: ["bg-danger-soft text-danger", "py-3.5 text-row"],
  tint: ["bg-surface-tint border border-border text-accent-strong", "py-3.5 text-row"],
  dangerSolid: ["bg-danger text-surface", "py-3.5 text-row"],
} as const;

export type ButtonVariant = keyof typeof variants;

// The design shows some actions as small pills (Choose photo); the rest fill the row.
const compactSize = "w-auto px-4 py-2.5 text-body whitespace-nowrap";

export function buttonClass(
  variant: ButtonVariant = "primary",
  className?: string,
  compact = false,
) {
  const [look, size] = variants[variant];
  return cn(
    "rounded-button flex min-h-touch items-center justify-center gap-2.5 text-center font-extrabold disabled:opacity-60",
    look,
    compact ? compactSize : `w-full px-4 ${size}`,
    className,
  );
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  compact?: boolean;
};

export function Button({ variant, compact, className, type = "button", ...props }: Props) {
  return <button type={type} className={buttonClass(variant, className, compact)} {...props} />;
}
