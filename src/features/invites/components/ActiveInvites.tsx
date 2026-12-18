"use client";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { copy } from "@/copy";

import { useRevokeInvite } from "./use-revoke-invite";

export type ActiveInvite = { id: string; expiresAt: string | null; usedCount: number };

/** Links that still work. Their URLs cannot be shown again, but each can be revoked. */
export function ActiveInvites({ invites }: { invites: ActiveInvite[] }) {
  const { ask, dialog } = useRevokeInvite();

  return (
    <>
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
              <Button variant="soft" className="w-auto! shrink-0" onClick={() => ask(invite.id)}>
                {copy.invite.revoke}
              </Button>
            </li>
          ))}
        </ul>
      </Card>
      {dialog}
    </>
  );
}
