"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { SectionTitle } from "@/components/ui/Card";
import { Segmented } from "@/components/ui/Segmented";
import { config } from "@/config";
import { copy } from "@/copy";
import { api, type ApiError, errorMessage } from "@/lib/api-client";
import { apiRoutes } from "@/routes";

import { type ActiveInvite, ActiveInvites } from "./ActiveInvites";
import { CreatedInvite } from "./CreatedInvite";

type Props = { groupId: string; groupName: string; spotsLeft: number; invites: ActiveInvite[] };

const expiryOptions = config.invite.expiryDays.map((days) => ({
  value: String(days),
  label: copy.invite.expiryOption(days),
}));

/** Make a link (shown once, with its QR) and manage the links that are still active. */
export function InvitePanel({ groupId, groupName, spotsLeft, invites }: Props) {
  const router = useRouter();
  const [days, setDays] = useState(String(config.invite.defaultExpiryDays));
  const [created, setCreated] = useState<string | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);

  async function create() {
    setBusy(true);
    const result = await api<{ invite: { url: string } }>(apiRoutes.groupInvites(groupId), "POST", {
      expiresInDays: Number(days),
    });
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setError(null);
    setCreated(result.data.invite.url);
    router.refresh();
  }

  return (
    <div className="px-page flex flex-col gap-3 pb-8">
      {error && <Alert>{errorMessage(error) ?? copy.errors.generic}</Alert>}
      {created && <CreatedInvite url={created} groupName={groupName} />}
      <div>
        <span className="text-text-muted text-meta mb-1.5 block font-extrabold tracking-wider uppercase">
          {copy.invite.expires}
        </span>
        <Segmented
          label={copy.invite.expires}
          options={expiryOptions}
          value={days}
          onChange={setDays}
        />
      </div>
      <Button onClick={create} disabled={busy}>
        {busy ? copy.invite.creating : created ? copy.invite.createNew : copy.invite.create}
      </Button>
      <p className="text-text-muted text-small text-center">
        {copy.invite.spotsLeft(spotsLeft, config.group.maxMembers)}
      </p>
      <SectionTitle>{copy.invite.activeTitle}</SectionTitle>
      <ActiveInvites invites={invites} />
    </div>
  );
}
