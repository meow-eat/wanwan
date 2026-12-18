"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card, SectionTitle } from "@/components/ui/Card";
import { Segmented } from "@/components/ui/Segmented";
import { Toast } from "@/components/ui/Toast";
import { config } from "@/config";
import { copy } from "@/copy";
import { api, type ApiError, errorMessage } from "@/lib/api-client";
import { copyText } from "@/lib/clipboard";
import { apiRoutes } from "@/routes";

import { type ActiveInvite, ActiveInvites } from "./ActiveInvites";
import { CreatedInvite } from "./CreatedInvite";
import { InviteActions } from "./InviteActions";
import { useRevokeInvite } from "./use-revoke-invite";

type Props = { groupId: string; groupName: string; spotsLeft: number; invites: ActiveInvite[] };
type Created = { id: string; url: string };

const expiryOptions = config.invite.expiryDays.map((days) => ({
  value: String(days),
  label: copy.invite.expiryOption(days),
}));

/** Make a link (shown once, with its QR) and manage the links that are still active. */
export function InvitePanel({ groupId, groupName, spotsLeft, invites }: Props) {
  const router = useRouter();
  const [days, setDays] = useState(String(config.invite.defaultExpiryDays));
  const [created, setCreated] = useState<Created | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const revoke = useRevokeInvite(() => setCreated(null));
  // Only phones and some browsers have the share sheet; others keep Copy.
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const others = invites.filter((invite) => invite.id !== created?.id);

  async function create() {
    setBusy(true);
    const result = await api<{ invite: Created }>(apiRoutes.groupInvites(groupId), "POST", {
      expiresInDays: Number(days),
    });
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setError(null);
    setCreated(result.data.invite);
    router.refresh();
  }

  async function copyLink(url: string) {
    setToast((await copyText(url)) ? copy.invite.copied : copy.invite.copyFailed);
  }

  function share(url: string) {
    // The person closing the share sheet is not an error, so a rejection is ignored.
    void navigator
      .share({ title: groupName, text: copy.invite.shareText(groupName), url })
      .catch(() => undefined);
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="px-page flex flex-col gap-3">
        {error && <Alert>{errorMessage(error) ?? copy.errors.generic}</Alert>}
        {created && <CreatedInvite url={created.url} onCopy={() => void copyLink(created.url)} />}
        <Card className="p-3.5">
          <span className="text-text-muted text-meta mb-1.5 block font-extrabold tracking-wider uppercase">
            {copy.invite.expires}
          </span>
          <Segmented
            label={copy.invite.expires}
            options={expiryOptions}
            value={days}
            onChange={setDays}
          />
        </Card>
        <p className="text-text-muted text-meta text-center">
          {copy.invite.spotsLeft(spotsLeft, config.group.maxMembers)}
        </p>
        {created && (
          <Button variant="secondary" onClick={create} disabled={busy}>
            {busy ? copy.invite.creating : copy.invite.createNew}
          </Button>
        )}
        {others.length > 0 && (
          <>
            <SectionTitle>{copy.invite.activeTitle}</SectionTitle>
            <ActiveInvites invites={others} />
          </>
        )}
      </div>
      <InviteActions
        created={created}
        busy={busy}
        canShare={canShare}
        onCreate={create}
        onShare={share}
        onCopy={(url) => void copyLink(url)}
        onRevoke={revoke.ask}
      />
      {revoke.dialog}
      <Toast message={toast} onDone={() => setToast(null)} />
    </div>
  );
}
