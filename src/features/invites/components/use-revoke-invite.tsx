"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { ConfirmSheet } from "@/components/ui/ConfirmSheet";
import { copy } from "@/copy";
import { api, errorMessage } from "@/lib/api-client";
import { apiRoutes } from "@/routes";

/** One confirm sheet and one DELETE for every "Revoke" button on the Invite screen. */
export function useRevokeInvite(onRevoked?: (id: string) => void) {
  const router = useRouter();
  const [revoking, setRevoking] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function revoke(id: string) {
    setBusy(true);
    const result = await api(apiRoutes.invite(id), "DELETE");
    setBusy(false);
    setRevoking(null);
    if (!result.ok) return setError(errorMessage(result.error) ?? copy.errors.generic);
    onRevoked?.(id);
    router.refresh();
  }

  const dialog: ReactNode = (
    <>
      {error && <Alert>{error}</Alert>}
      <ConfirmSheet
        open={revoking !== null}
        onClose={() => setRevoking(null)}
        onConfirm={() => revoking && void revoke(revoking)}
        title={copy.invite.revokeTitle}
        body={copy.invite.revokeBody}
        confirmLabel={copy.invite.revoke}
        variant="danger"
        busy={busy}
      />
    </>
  );
  return { ask: setRevoking, dialog };
}
