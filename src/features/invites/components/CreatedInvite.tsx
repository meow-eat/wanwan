"use client";

import { Copy, Share2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { iconSize } from "@/components/ui/icon-size";
import { Toast } from "@/components/ui/Toast";
import { copy } from "@/copy";
import { copyText } from "@/lib/clipboard";

import { InviteQr } from "./InviteQr";

type Props = { url: string; groupName: string };

/** The one time the full link is shown: the database keeps only its hash. */
export function CreatedInvite({ url, groupName }: Props) {
  const [toast, setToast] = useState<string | null>(null);
  // Only phones and some browsers have the share sheet; others keep Copy.
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  return (
    <Card className="flex flex-col items-center gap-3 p-4">
      <p className="text-text-muted text-body text-center">{copy.invite.scanHint}</p>
      <InviteQr url={url} />
      <div className="w-full">
        <span className="text-text-muted text-meta block font-extrabold tracking-wider uppercase">
          {copy.invite.linkLabel}
        </span>
        <output
          data-testid="invite-url"
          className="rounded-field border-border-field text-body mt-1.5 block w-full border px-3.5 py-3 font-bold break-all"
        >
          {url}
        </output>
      </div>
      <p className="text-text-muted text-small text-center">{copy.invite.shownOnce}</p>
      <div className="flex w-full flex-col gap-2.5">
        <Button
          onClick={async () =>
            setToast((await copyText(url)) ? copy.invite.copied : copy.invite.copyFailed)
          }
        >
          <Copy size={iconSize.sm} aria-hidden />
          {copy.invite.copy}
        </Button>
        {canShare && (
          <Button
            variant="secondary"
            onClick={() =>
              // The person closing the share sheet is not an error, so a rejection is ignored.
              void navigator
                .share({ title: groupName, text: copy.invite.shareText(groupName), url })
                .catch(() => undefined)
            }
          >
            <Share2 size={iconSize.sm} aria-hidden />
            {copy.invite.share}
          </Button>
        )}
      </div>
      <Toast message={toast} onDone={() => setToast(null)} />
    </Card>
  );
}
