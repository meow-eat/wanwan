import { PageHeader } from "@/components/layout/PageHeader";
import { Screen } from "@/components/layout/Screen";
import { copy } from "@/copy";
import { requireUser } from "@/features/auth/server/current-user";
import { CategoryManager } from "@/features/categories/components/CategoryManager";
import { loadCategoryPage } from "@/features/categories/server/page-data";
import { routes } from "@/routes";

export const metadata = { title: copy.categories.title };

export default async function Page() {
  const user = await requireUser();
  const { categories, canEdit } = await loadCategoryPage(user.id);
  return (
    <Screen>
      <PageHeader title={copy.categories.title} back={routes.settings} />
      <div className="px-page flex flex-1 flex-col gap-3 pb-8">
        <CategoryManager categories={categories} canEdit={canEdit} />
      </div>
    </Screen>
  );
}
