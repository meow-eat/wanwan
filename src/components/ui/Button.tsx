import type { ButtonHTMLAttributes } from "react";

import { cn } from "@/lib/cn";

const variants = {
  primary: "bg-primary text-on-primary active:bg-primary-pressed py-button-y text-card",
  secondary: "bg-surface border border-border text-text py-3.5 text-row",
  soft: "bg-surface-tint text-on-primary rounded-field! py-2.5 text-body",
  danger: "bg-danger-soft text-danger py-3.5 text-row",
  // Invite people on the Members tab (GroupMembers screen): a tinted pill, a friendly action.
  tint: "bg-surface-tint border border-border text-accent-strong py-3.5 text-row",
  // The final "Delete" in a confirm sheet (DeleteGroup screen): solid, so it reads as the last step.
  dangerSolid: "bg-danger text-surface py-3.5 text-row",
} as const;

export type ButtonVariant = keyof typeof variants;

/** Also used to style links that look like buttons. */
export function buttonClass(variant: ButtonVariant = "primary", className?: string) {
  return cn(
    "rounded-button flex min-h-touch w-full items-center justify-center gap-2.5 px-4 text-center font-extrabold disabled:opacity-60",
    variants[variant],
    className,
  );
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant };

export function Button({ variant, className, type = "button", ...props }: Props) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}
