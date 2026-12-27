import { Button } from "@/components/ui/Button";
import { copy } from "@/copy";

const t = copy.poll;

type Props = {
  saving: boolean;
  onSave: () => void;
  /** Who picks, when that is someone else. */
  picker: string | null;
};

/** The foot of the vote: save, and who has the last word. */
export function SaveVotes({ saving, onSave, picker }: Props) {
  return (
    <>
      <Button className="mt-2" onClick={onSave} disabled={saving}>
        {t.save}
      </Button>
      {picker && <p className="text-text-muted text-meta text-center">{t.onlyPicker(picker)}</p>}
    </>
  );
}
