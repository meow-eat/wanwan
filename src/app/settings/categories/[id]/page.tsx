import { notFound, redirect } from "next/navigation";

import { PageHeader } from "@/components/layout/PageHeader";
import { Screen } from "@/components/layout/Screen";
import { copy } from "@/copy";
import { requireUser } from "@/features/auth/server/current-user";
import { CategoryForm } from "@/features/categories/components/CategoryForm";
import { loadCategory } from "@/features/categories/server/page-data";
import { AppError } from "@/lib/errors";
import { routes } from "@/routes";

export const metadata = { title: copy.categories.editTitle };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const loaded = await loadCategory(user.id, (await params).id).catch((error) => {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    throw error;
  });
  // A group's category has its own page under that group.
  if (loaded.groupId) redirect(routes.groupCategory(loaded.groupId, loaded.category.id));
  return (
    <Screen>
      <PageHeader title={copy.categories.editTitle} back={routes.categories} />
      <CategoryForm category={loaded.category} />
    </Screen>
  );
}
