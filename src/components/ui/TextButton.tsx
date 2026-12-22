import type { ButtonHTMLAttributes } from "react";

import { cn } from "@/lib/cn";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "danger" | "muted" };

/** A quiet action under the main button: words only. */
export function TextButton({ tone = "muted", className, type = "button", ...props }: Props) {
  return (
    <button
      type={type}
      className={cn(
        "min-h-touch text-body font-extrabold disabled:opacity-60",
        tone === "danger" ? "text-danger" : "text-text-muted",
        className,
      )}
      {...props}
    />
  );
}
