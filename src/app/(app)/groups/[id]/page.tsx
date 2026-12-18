import { copy } from "@/copy";
import { TabSoon } from "@/features/groups/components/TabSoon";
import { requireGroup } from "@/features/groups/server/current";

export const metadata = { title: copy.groups.events };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireGroup((await params).id);
  return <TabSoon mascot="calendar" />;
}
