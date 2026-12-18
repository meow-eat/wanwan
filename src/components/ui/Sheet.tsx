"use client";

import { type ReactNode, useEffect, useId, useRef } from "react";

type Props = { open: boolean; onClose: () => void; title: string; children: ReactNode };

/** Bottom sheet on the native dialog element, which handles focus trapping and Escape. */
export function Sheet({ open, onClose, title, children }: Props) {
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
      onClose={onClose}
      onClick={(event) => event.target === ref.current && onClose()}
      aria-labelledby={titleId}
      className="bg-surface text-text backdrop:bg-overlay max-w-app rounded-t-card m-auto mb-0 w-full p-0"
    >
      <div className="p-page pb-[calc(var(--spacing-page)+env(safe-area-inset-bottom))]">
        <h2 id={titleId} className="text-heading mb-2">
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  );
}
