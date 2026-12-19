"use client";

import { Alert } from "@/components/ui/Alert";
import { Button, type ButtonVariant } from "@/components/ui/Button";
import { useToast } from "@/components/ui/ToastProvider";
import { copy } from "@/copy";
import { errorMessage } from "@/lib/api-client";
import { apiRoutes } from "@/routes";

import { useGroupRequest } from "../hooks/use-group-request";

type Props = { groupId: string; variant?: ButtonVariant };

export function RestoreGroupButton({ groupId, variant = "soft" }: Props) {
  const showToast = useToast();
  const { run, busy, error } = useGroupRequest<{ skipped: number }>(
    apiRoutes.restoreGroup(groupId),
    "POST",
  );
  const message = error ? errorMessage(error) : undefined;

  return (
    <>
      {message && <Alert>{message}</Alert>}
      <Button
        variant={variant}
        disabled={busy}
        onClick={() =>
          run(({ skipped }) =>
            showToast(skipped > 0 ? copy.groups.restoredSkipped(skipped) : copy.groups.restored),
          )
        }
      >
        {copy.groups.restore}
      </Button>
    </>
  );
}
