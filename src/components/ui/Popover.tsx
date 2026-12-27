"use client";

import { type ReactNode, type RefObject, useEffect, useRef } from "react";

import { cn } from "@/lib/cn";

type Props = {
  open: boolean;
  onClose: () => void;
  /** The button that opened it: a tap on it is its own toggle, not an outside tap. */
  triggerRef: RefObject<HTMLElement | null>;
  label: string;
  children: ReactNode;
  className?: string;
};

/**
 * A small panel right under its row, for the calendar and the time. It is as wide as the nearest
 * `relative` parent, closes on Escape or a tap outside, and has no shadow (the look is flat).
 */
export function Popover({ open, onClose, triggerRef, label, children, className }: Props) {
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panel.current?.contains(target) && !triggerRef.current?.contains(target)) onClose();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // Inside a sheet, the browser would close the sheet with the same key press.
      event.preventDefault();
      onClose();
      triggerRef.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open, onClose, triggerRef]);

  if (!open) return null;
  return (
    <div
      ref={panel}
      role="dialog"
      aria-label={label}
      className={cn(
        "border-border-field bg-surface rounded-card absolute inset-x-0 top-full z-20 mt-1 border p-3",
        className,
      )}
    >
      {children}
    </div>
  );
}
