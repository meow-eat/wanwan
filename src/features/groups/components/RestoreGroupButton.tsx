"use client";

import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Toast } from "@/components/ui/Toast";
import { copy } from "@/copy";
import { errorMessage } from "@/lib/api-client";
import { apiRoutes } from "@/routes";

import { useGroupRequest } from "../hooks/use-group-request";

export function RestoreGroupButton({ groupId }: { groupId: string }) {
  const [toast, setToast] = useState<string | null>(null);
  const { run, busy, error } = useGroupRequest<{ skipped: number }>(
    apiRoutes.restoreGroup(groupId),
    "POST",
  );
  const message = error ? errorMessage(error) : undefined;

  return (
    <>
      {message && <Alert>{message}</Alert>}
      <Button
        variant="soft"
        disabled={busy}
        onClick={() =>
          run(({ skipped }) =>
            setToast(skipped > 0 ? copy.groups.restoredSkipped(skipped) : copy.groups.restored),
          )
        }
      >
        {copy.groups.restore}
      </Button>
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
