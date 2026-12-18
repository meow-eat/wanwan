import { Copy } from "lucide-react";

import { Card } from "@/components/ui/Card";
import { iconSize } from "@/components/ui/icon-size";
import { copy } from "@/copy";

import { InviteQr } from "./InviteQr";

type Props = { url: string; onCopy: () => void };

/** The one time the full link is shown: the database keeps only its hash. */
export function CreatedInvite({ url, onCopy }: Props) {
  return (
    <>
      <Card className="flex flex-col items-center gap-2 p-4">
        <InviteQr url={url} />
        <p className="text-text-muted text-meta text-center">{copy.invite.scanHint}</p>
      </Card>
      <Card className="p-3.5">
        <span className="text-text-muted text-meta block font-extrabold tracking-wider uppercase">
          {copy.invite.linkLabel}
        </span>
        <div className="mt-1.5 flex items-center gap-2">
          <output
            data-testid="invite-url"
            className="rounded-field bg-surface-tint text-body block min-w-0 flex-1 truncate px-3 py-2.5 font-bold"
          >
            {url}
          </output>
          <button
            type="button"
            aria-label={copy.invite.copy}
            onClick={onCopy}
            className="rounded-icon bg-primary text-on-primary size-touch flex flex-none items-center justify-center"
          >
            <Copy size={iconSize.sm} aria-hidden />
          </button>
        </div>
        <p className="text-text-muted text-meta mt-2">{copy.invite.shownOnce}</p>
      </Card>
    </>
  );
}
