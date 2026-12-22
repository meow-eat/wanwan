import { ChevronDown } from "lucide-react";
import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

import { cn } from "@/lib/cn";

import { iconSize } from "./icon-size";

// text-field (16px) stops iOS Safari from zooming in when a field gets focus.
export const fieldClass =
  "w-full rounded-field border border-border-field bg-surface px-4 py-2 min-h-touch text-field text-text placeholder:text-text-faint aria-invalid:border-danger";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldClass, className)} {...props} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(fieldClass, className)} {...props} />;
}

/**
 * A select with the app's own arrow, set in from the right edge. The browser's arrow sits against
 * the edge and cannot be moved, so it is hidden (`appearance-none`) and drawn here instead.
 */
export function Select({
  className,
  wrapperClassName,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { wrapperClassName?: string }) {
  return (
    <div className={cn("relative", wrapperClassName)}>
      <select className={cn(fieldClass, "appearance-none pr-11", className)} {...props}>
        {children}
      </select>
      <ChevronDown
        size={iconSize.sm}
        aria-hidden
        className="text-text-muted pointer-events-none absolute top-1/2 right-4 -translate-y-1/2"
      />
    </div>
  );
}
