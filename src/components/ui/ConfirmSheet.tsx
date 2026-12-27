"use client";

import { copy } from "@/copy";

import { Alert } from "./Alert";
import { Button, type ButtonVariant } from "./Button";
import { Sheet } from "./Sheet";

type Props = {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  body: string;
  confirmLabel: string;
  /** Defaults to "Cancel". */
  cancelLabel?: string;
  variant?: ButtonVariant;
  busy?: boolean;
  /** Why the last try failed. It belongs in the sheet, which covers the page. */
  error?: string;
};

export function ConfirmSheet(props: Props) {
  const { open, onClose, onConfirm, title, body, confirmLabel, cancelLabel, variant } = props;
  const { busy, error } = props;
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <p className="text-text-muted text-body mb-4">{body}</p>
      <div className="flex flex-col gap-2.5">
        {error && <Alert>{error}</Alert>}
        <Button variant={variant} onClick={onConfirm} disabled={busy}>
          {confirmLabel}
        </Button>
        <Button variant="secondary" onClick={onClose}>
          {cancelLabel ?? copy.common.cancel}
        </Button>
      </div>
    </Sheet>
  );
}
