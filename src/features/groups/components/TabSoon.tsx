import { EmptyState } from "@/components/ui/EmptyState";
import type { MascotName } from "@/components/ui/Mascot";
import { copy } from "@/copy";

/** A group tab whose feature arrives in a later milestone. */
export function TabSoon({ mascot }: { mascot: MascotName }) {
  return (
    <EmptyState heading="h2" mascot={mascot} title={copy.common.comingSoon} body={copy.soon.body} />
  );
}
