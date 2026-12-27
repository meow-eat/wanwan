import type { ButtonHTMLAttributes } from "react";

import { cn } from "@/lib/cn";

import { pressMotion } from "./press";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "danger" | "muted" };

/** A quiet action under the main button: words only. */
export function TextButton({ tone = "muted", className, type = "button", ...props }: Props) {
  return (
    <button
      type={type}
      className={cn(
        "min-h-touch text-body font-extrabold underline-offset-4 disabled:opacity-60",
        "enabled:hover:underline",
        pressMotion,
        "active:scale-95",
        tone === "danger" ? "text-danger" : "text-text-muted enabled:hover:text-accent",
        className,
      )}
      {...props}
    />
  );
}
