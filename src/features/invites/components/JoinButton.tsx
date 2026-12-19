"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { copy } from "@/copy";
import { api, type ApiError, errorMessage } from "@/lib/api-client";
import { apiRoutes, routes } from "@/routes";

/** Joins, then opens the group. If the link just stopped working, the page is shown again. */
export function JoinButton({ token, label }: { token: string; label: string }) {
  const router = useRouter();
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);

  async function join() {
    setBusy(true);
    const result = await api<{ groupId: string }>(apiRoutes.join(token), "POST");
    if (result.ok) return router.replace(routes.group(result.data.groupId));
    setBusy(false);
    // The server decides what "full" or "expired" looks like, so ask it again.
    if (result.error.code === "GROUP_FULL" || result.error.code === "INVITE_UNAVAILABLE") {
      return router.refresh();
    }
    setError(result.error);
  }

  return (
    <>
      {error && <Alert>{errorMessage(error) ?? copy.errors.generic}</Alert>}
      <Button onClick={join} disabled={busy}>
        {label}
      </Button>
    </>
  );
}
