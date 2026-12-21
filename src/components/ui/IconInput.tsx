import type { LucideIcon } from "lucide-react";
import type { InputHTMLAttributes } from "react";

import { cn } from "@/lib/cn";

import { iconSize } from "./icon-size";
import { Input } from "./Input";

/** A text field with a small icon inside its left edge, as the design draws Place and Link. */
export function IconInput({
  icon: Icon,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { icon: LucideIcon }) {
  return (
    <div className="relative">
      <Icon
        size={iconSize.sm}
        aria-hidden
        className="text-accent pointer-events-none absolute top-1/2 left-4 -translate-y-1/2"
      />
      <Input className={cn("pl-11", className)} {...props} />
    </div>
  );
}
