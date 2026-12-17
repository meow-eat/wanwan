import { EmptyState } from "@/components/ui/EmptyState";
import { copy } from "@/copy";

export const metadata = { title: copy.tabs.memories.title };

export default function MemoriesPage() {
  return (
    <EmptyState mascot="camera" title={copy.tabs.memories.title} body={copy.tabs.memories.body} />
  );
}
