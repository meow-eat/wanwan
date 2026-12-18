"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmSheet } from "@/components/ui/ConfirmSheet";
import { copy } from "@/copy";
import { api, errorMessage } from "@/lib/api-client";
import { apiRoutes } from "@/routes";

export type ActiveInvite = { id: string; expiresAt: string | null; usedCount: number };

/** Links that still work. Their URLs cannot be shown again, but each can be revoked. */
export function ActiveInvites({ invites }: { invites: ActiveInvite[] }) {
  const router = useRouter();
  const [revoking, setRevoking] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function revoke(id: string) {
    setBusy(true);
    const result = await api(apiRoutes.invite(id), "DELETE");
    setBusy(false);
    setRevoking(null);
    if (result.ok) router.refresh();
    else setError(errorMessage(result.error) ?? copy.errors.generic);
  }

  if (invites.length === 0) {
    return <p className="text-text-muted text-body">{copy.invite.noneActive}</p>;
  }
  return (
    <>
      {error && <Alert>{error}</Alert>}
      <Card>
        <ul>
          {invites.map((invite) => (
            <li
              key={invite.id}
              className="border-divider flex items-center gap-3 px-3.5 py-2.5 not-first:border-t"
            >
              <span className="min-w-0 flex-1">
                <span className="text-row block font-bold">
                  {invite.expiresAt && (
                    // Shown in the device time zone, which the server does not know.
                    <time dateTime={invite.expiresAt} suppressHydrationWarning>
                      {copy.invite.expiresOn(new Date(invite.expiresAt).toLocaleDateString())}
                    </time>
                  )}
                </span>
                <span className="text-text-muted text-meta block">
                  {copy.invite.joinedCount(invite.usedCount)}
                </span>
              </span>
              <Button
                variant="soft"
                className="w-auto! shrink-0"
                onClick={() => setRevoking(invite.id)}
              >
                {copy.invite.revoke}
              </Button>
            </li>
          ))}
        </ul>
      </Card>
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
}
