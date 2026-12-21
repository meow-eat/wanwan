"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";

import { api, type ApiError, errorMessage } from "@/lib/api-client";

import { Alert } from "./Alert";
import { ConfirmSheet } from "./ConfirmSheet";
import { iconSize } from "./icon-size";

type Props = {
  label: string;
  /** The design shows a bin on some delete buttons and plain red text on others. */
  withIcon?: boolean;
  /** Small print under the button. */
  hint?: ReactNode;
  /** The API path that deletes, and where to go once it has. */
  path: string;
  next: string;
  sheet: { title: string; body: string; confirmLabel: string; cancelLabel: string };
};

/** A red "Delete …" button with a confirm sheet, for the bottom of an edit page. */
export function DeleteAction({ label, withIcon = true, hint, path, next, sheet }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function remove() {
    setBusy(true);
    const result = await api(path, "DELETE");
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      setOpen(false);
      return;
    }
    router.push(next);
    router.refresh();
  }

  const message = error ? errorMessage(error) : undefined;
  return (
    <div className="flex flex-col items-center gap-1.5 pt-2 text-center">
      {message && <Alert>{message}</Alert>}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-danger min-h-touch text-body flex items-center gap-2 font-extrabold"
      >
        {withIcon && <Trash2 size={iconSize.sm} aria-hidden />}
        {label}
      </button>
      {hint && <p className="text-text-muted text-small">{hint}</p>}
      <ConfirmSheet
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={remove}
        {...sheet}
        variant="dangerSolid"
        busy={busy}
      />
    </div>
  );
}
