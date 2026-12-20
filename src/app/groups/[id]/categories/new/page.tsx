import { redirect } from "next/navigation";

import { PageHeader } from "@/components/layout/PageHeader";
import { Screen } from "@/components/layout/Screen";
import { copy } from "@/copy";
import { CategoryForm } from "@/features/categories/components/CategoryForm";
import { loadCategoryPage } from "@/features/categories/server/page-data";
import { requireGroup } from "@/features/groups/server/current";
import { routes } from "@/routes";

export const metadata = { title: copy.categories.newTitle };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { user, group } = await requireGroup((await params).id);
  const { canEdit } = await loadCategoryPage(user.id, group.id);
  if (!canEdit) redirect(routes.groupCategories(group.id));
  return (
    <Screen>
      <PageHeader title={copy.categories.newTitle} back={routes.groupCategories(group.id)} />
      <CategoryForm groupId={group.id} />
    </Screen>
  );
}
