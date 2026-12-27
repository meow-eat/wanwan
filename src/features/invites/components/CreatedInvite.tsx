import { Copy } from "lucide-react";

import { Card } from "@/components/ui/Card";
import { iconSize } from "@/components/ui/icon-size";
import { IconButton } from "@/components/ui/IconButton";
import { copy } from "@/copy";

import { InviteQr } from "./InviteQr";

type Props = {
  url: string;
  onCopy: () => void;
  /** Under the QR code. Defaults to the friends-group text. */
  hint?: string;
  /** Above the link. Defaults to the friends-group text. */
  label?: string;
  /** Under the link. Defaults to the "shown once" warning. */
  linkNote?: string;
};

/** The one time the full link is shown: the database keeps only its hash. */
export function CreatedInvite({
  url,
  onCopy,
  hint = copy.invite.scanHint,
  label = copy.invite.linkLabel,
  linkNote = copy.invite.shownOnce,
}: Props) {
  return (
    <>
      <Card className="flex flex-col items-center gap-2 p-4">
        <InviteQr url={url} />
        <p className="text-text-muted text-meta text-center">{hint}</p>
      </Card>
      <Card className="p-3.5">
        <span className="text-text-muted text-meta block font-extrabold tracking-wider uppercase">
          {label}
        </span>
        <div className="mt-1.5 flex items-center gap-2">
          <output
            data-testid="invite-url"
            className="rounded-field bg-surface-tint text-body block min-w-0 flex-1 truncate px-3 py-2.5 font-bold"
          >
            {url}
          </output>
          <IconButton variant="primary" label={copy.invite.copy} onClick={onCopy}>
            <Copy size={iconSize.sm} aria-hidden />
          </IconButton>
        </div>
        <p className="text-text-muted text-meta mt-2">{linkNote}</p>
      </Card>
    </>
  );
}
