"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { Fragment, type ReactNode, useState } from "react";

import { api, type ApiError, errorMessage } from "@/lib/api-client";

import { Alert } from "./Alert";
import { Button } from "./Button";
import { ConfirmSheet } from "./ConfirmSheet";
import { iconSize } from "./icon-size";

type Props = {
  label: string;
  /** The design shows a bin on some delete buttons and plain red text on others. */
  withIcon?: boolean;
  /** Small print under the button. */
  hint?: ReactNode;
  /** The API path that deletes. */
  path: string;
  /** The design draws the delete of a to-do as an outlined button, not as plain red text. */
  outlined?: boolean;
  sheet: { title: string; body: string; confirmLabel: string; cancelLabel: string };
} & (
  | { /** Where to go once it is deleted. */ next: string; onDeleted?: never }
  | {
      /** Stays on the page, for a sheet that closes itself. */ onDeleted: () => void;
      next?: never;
    }
);

/** A red "Delete …" button with a confirm sheet, for the bottom of an edit page. */
export function DeleteAction(props: Props) {
  const { label, withIcon = true, hint, path, outlined, sheet } = props;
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
    if (props.onDeleted) return props.onDeleted();
    router.push(props.next);
    router.refresh();
  }

  const message = error ? errorMessage(error) : undefined;
  // The outlined button is one of a form's buttons: the form groups and spaces it, so no wrapper.
  const Wrapper = outlined ? Fragment : "div";
  const wrapperProps = outlined
    ? {}
    : { className: "flex flex-col items-center gap-1.5 text-center" };
  return (
    <Wrapper {...wrapperProps}>
      {message && <Alert>{message}</Alert>}
      {outlined ? (
        <Button variant="secondary" className="text-danger" onClick={() => setOpen(true)}>
          {label}
        </Button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="text-danger min-h-touch text-body flex items-center gap-2 font-extrabold"
        >
          {withIcon && <Trash2 size={iconSize.sm} aria-hidden />}
          {label}
        </button>
      )}
      {hint && <p className="text-text-muted text-small">{hint}</p>}
      <ConfirmSheet
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={remove}
        {...sheet}
        variant="dangerSolid"
        busy={busy}
      />
    </Wrapper>
  );
}
