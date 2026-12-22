"use client";

import { type ReactNode, useEffect, useId, useRef } from "react";

import { Mascot, type MascotName } from "./Mascot";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Drawn beside the title, for the sheets the design gives a mascot. */
  mascot?: MascotName;
  children: ReactNode;
};

/** Bottom sheet on the native dialog element, which handles focus trapping and Escape. */
export function Sheet({ open, onClose, title, mascot, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      // A sheet opened from inside another one sends its close event up to it too.
      onClose={(event) => event.target === ref.current && onClose()}
      onClick={(event) => event.target === ref.current && onClose()}
      aria-labelledby={titleId}
      className="bg-surface text-text backdrop:bg-overlay max-w-app rounded-t-card m-auto mb-0 w-full p-0"
    >
      <div className="p-page pb-[calc(var(--spacing-page)+env(safe-area-inset-bottom))]">
        <div aria-hidden className="bg-border mx-auto mb-3.5 h-1.5 w-10 rounded-full" />
        <div className="mb-2 flex items-center gap-3.5">
          {mascot && <Mascot name={mascot} size="heading" />}
          <h2 id={titleId} className="text-heading">
            {title}
          </h2>
        </div>
        {children}
      </div>
    </dialog>
  );
}
