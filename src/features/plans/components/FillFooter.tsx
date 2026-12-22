"use client";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ConfirmSheet } from "@/components/ui/ConfirmSheet";
import { copy } from "@/copy";

import type { useFill } from "./use-fill";

/** The button under Paste and Split, with the "replace what you wrote?" sheet. */
export function FillFooter({
  fill,
  disabled,
}: {
  fill: ReturnType<typeof useFill>;
  disabled: boolean;
}) {
  const t = copy.plans;
  return (
    <div className="mt-auto flex flex-col gap-2.5 pt-4">
      {fill.message && <Alert>{fill.message}</Alert>}
      <Button disabled={disabled || fill.busy} onClick={fill.fill}>
        {t.fill}
      </Button>
      <ConfirmSheet
        open={fill.asking}
        onClose={fill.cancel}
        onConfirm={fill.write}
        title={t.replaceTitle}
        body={t.replaceBody(fill.replaced)}
        confirmLabel={t.replace(fill.replaced)}
        cancelLabel={t.keepWritten}
        busy={fill.busy}
      />
    </div>
  );
}
