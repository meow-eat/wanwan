"use client";

import Link from "next/link";
import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button, buttonClass } from "@/components/ui/Button";
import { Toast } from "@/components/ui/Toast";
import { copy } from "@/copy";
import { CreatedInvite } from "@/features/invites/components/CreatedInvite";
import { api, type ApiError, errorMessage } from "@/lib/api-client";
import { copyText } from "@/lib/clipboard";
import { apiRoutes, routes } from "@/routes";

import { PersonIntro } from "./PersonIntro";

/** Makes the duo group, then its single-use link, and shows the link once with its QR. */
async function makePersonalLink() {
  const group = await api<{ group: { id: string } }>(apiRoutes.groups, "POST", { kind: "duo" });
  if (!group.ok) return group;
  return api<{ invite: { url: string } }>(apiRoutes.groupInvites(group.data.group.id), "POST");
}

export function AddPersonPanel() {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  // Only phones and some browsers have the share sheet; others keep Copy.
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  async function create() {
    setBusy(true);
    const result = await makePersonalLink();
    setBusy(false);
    if (!result.ok) return setError(result.error);
    setError(null);
    setUrl(result.data.invite.url);
  }

  async function copyLink(link: string) {
    setToast((await copyText(link)) ? copy.invite.copied : copy.invite.copyFailed);
  }

  function shareLink(link: string) {
    // The person closing the share sheet is not an error, so a rejection is ignored.
    void navigator
      .share({ title: copy.appName, text: copy.myPerson.shareText, url: link })
      .catch(() => undefined);
  }

  return (
    <div className="px-page flex flex-1 flex-col gap-3 pb-8">
      {error && <Alert>{errorMessage(error) ?? copy.errors.generic}</Alert>}
      {url ? (
        <CreatedInvite
          url={url}
          label={copy.myPerson.linkLabel}
          hint={copy.myPerson.scanNote}
          linkNote={copy.myPerson.linkNote}
          onCopy={() => void copyLink(url)}
        />
      ) : (
        <PersonIntro />
      )}
      <div className="mt-auto flex flex-col gap-2.5 pt-3">
        {url ? (
          <Button onClick={() => (canShare ? shareLink(url) : void copyLink(url))}>
            {canShare ? copy.invite.share : copy.invite.copy}
          </Button>
        ) : (
          <>
            <Button onClick={create} disabled={busy}>
              {busy ? copy.myPerson.makingLink : copy.myPerson.createInvite}
            </Button>
            <p className="text-text-muted text-small -mt-0.5 text-center">
              {copy.myPerson.createNote}
            </p>
          </>
        )}
        <Link href={routes.groups} className={buttonClass("secondary")}>
          {copy.myPerson.notNow}
        </Link>
      </div>
      <Toast message={toast} onDone={() => setToast(null)} />
    </div>
  );
}
