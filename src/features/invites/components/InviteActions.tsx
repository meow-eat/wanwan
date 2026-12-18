import { Button } from "@/components/ui/Button";
import { copy } from "@/copy";

type Props = {
  created: { id: string; url: string } | null;
  busy: boolean;
  canShare: boolean;
  onCreate: () => void;
  onShare: (url: string) => void;
  onCopy: (url: string) => void;
  onRevoke: (id: string) => void;
};

/** The buttons pinned to the bottom: make a link first, then share or revoke it. */
export function InviteActions({
  created,
  busy,
  canShare,
  onCreate,
  onShare,
  onCopy,
  onRevoke,
}: Props) {
  return (
    <div className="px-page mt-auto flex flex-col gap-2.5 pt-2.5 pb-8">
      {created ? (
        <>
          <Button onClick={() => (canShare ? onShare(created.url) : onCopy(created.url))}>
            {canShare ? copy.invite.share : copy.invite.copy}
          </Button>
          <button
            type="button"
            onClick={() => onRevoke(created.id)}
            className="text-danger text-body min-h-touch font-extrabold"
          >
            {copy.invite.revokeThis}
          </button>
        </>
      ) : (
        <Button onClick={onCreate} disabled={busy}>
          {busy ? copy.invite.creating : copy.invite.create}
        </Button>
      )}
    </div>
  );
}
