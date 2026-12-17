import { PageHeader } from "@/components/layout/PageHeader";
import { Screen } from "@/components/layout/Screen";
import { copy } from "@/copy";
import { requireUser } from "@/features/auth/server/current-user";
import { GroupForm } from "@/features/groups/components/GroupForm";
import { routes } from "@/routes";

export const metadata = { title: copy.groups.newTitle };

export default async function NewGroupPage() {
  await requireUser();
  return (
    <Screen>
      <PageHeader title={copy.groups.newTitle} back={routes.groups} />
      <div className="px-page pb-8">
        <GroupForm />
      </div>
    </Screen>
  );
}
