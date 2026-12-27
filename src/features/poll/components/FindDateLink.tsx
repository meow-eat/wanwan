import { TextButton } from "@/components/ui/TextButton";
import { copy } from "@/copy";

/** "Not sure? Find a date", or why it cannot be used yet. */
export function FindDateLink({ enabled, onClick }: { enabled: boolean; onClick: () => void }) {
  if (!enabled) {
    return <p className="text-text-muted text-small font-bold">{copy.poll.needsGroup}</p>;
  }
  return <TextButton onClick={onClick}>{copy.events.findDate}</TextButton>;
}
