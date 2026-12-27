import { ConfirmSheet } from "@/components/ui/ConfirmSheet";
import { copy } from "@/copy";

const t = copy.poll;

type Props = {
  /** The date as a title says it. */
  label: string;
  free: number;
  members: number;
  busy: boolean;
  error?: string;
  onPick: () => void;
  onClose: () => void;
};

/** "Pick Sat, Dec 26?": the last step before the vote closes. */
export function PickSheet({ label, free, members, busy, error, onPick, onClose }: Props) {
  return (
    <ConfirmSheet
      open
      onClose={onClose}
      onConfirm={onPick}
      title={t.pickTitle(label)}
      body={t.pickBody(free, members)}
      confirmLabel={t.pickName(label)}
      cancelLabel={t.keepVoting}
      busy={busy}
      error={error}
    />
  );
}
