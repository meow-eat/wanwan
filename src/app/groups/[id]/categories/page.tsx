import { PageHeader } from "@/components/layout/PageHeader";
import { Screen } from "@/components/layout/Screen";
import { Callout } from "@/components/ui/Callout";
import { copy } from "@/copy";
import { CategoryManager } from "@/features/categories/components/CategoryManager";
import { loadCategoryPage } from "@/features/categories/server/page-data";
import { requireGroup } from "@/features/groups/server/current";
import { routes } from "@/routes";

export const metadata = { title: copy.categories.title };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { user, group } = await requireGroup((await params).id);
  const { categories, canEdit } = await loadCategoryPage(user.id, group.id);
  const note =
    group.status === "archived" ? copy.categories.groupArchived : copy.categories.groupOwnerOnly;
  return (
    <Screen>
      <PageHeader title={copy.categories.title} back={routes.categories} />
      <div className="px-page flex flex-1 flex-col gap-3 pb-8">
        <p className="text-text-muted text-body break-words">
          {group.kind === "duo" ? copy.settings.myPerson : group.name}
        </p>
        {!canEdit && <Callout>{note}</Callout>}
        <CategoryManager categories={categories} canEdit={canEdit} groupId={group.id} />
      </div>
    </Screen>
  );
}
