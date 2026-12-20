import { notFound, redirect } from "next/navigation";

import { PageHeader } from "@/components/layout/PageHeader";
import { Screen } from "@/components/layout/Screen";
import { copy } from "@/copy";
import { CategoryForm } from "@/features/categories/components/CategoryForm";
import { loadCategory } from "@/features/categories/server/page-data";
import { requireGroup } from "@/features/groups/server/current";
import { AppError } from "@/lib/errors";
import { routes } from "@/routes";

export const metadata = { title: copy.categories.editTitle };

type Props = { params: Promise<{ id: string; "category-id": string }> };

export default async function Page({ params }: Props) {
  const { id, "category-id": categoryId } = await params;
  const { user, group } = await requireGroup(id);
  const loaded = await loadCategory(user.id, categoryId).catch((error) => {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    throw error;
  });
  // The address must name the category's own group.
  if (loaded.groupId !== group.id) notFound();
  // Someone who may not change it goes back to the list, which shows it read-only.
  if (!loaded.canEdit) redirect(routes.groupCategories(group.id));
  return (
    <Screen>
      <PageHeader title={copy.categories.editTitle} back={routes.groupCategories(group.id)} />
      <CategoryForm category={loaded.category} groupId={group.id} />
    </Screen>
  );
}
