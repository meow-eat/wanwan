import { Heart, Users } from "lucide-react";

import { PageHeader } from "@/components/layout/PageHeader";
import { Screen } from "@/components/layout/Screen";
import { Card, SectionTitle } from "@/components/ui/Card";
import { ListRow } from "@/components/ui/ListRow";
import { copy } from "@/copy";
import { getDb } from "@/db/client";
import { systemClock } from "@/domain/clock";
import { requireUser } from "@/features/auth/server/current-user";
import { CategoryManager } from "@/features/categories/components/CategoryManager";
import { loadCategoryPage } from "@/features/categories/server/page-data";
import { listGroups } from "@/features/groups/server/service";
import { routes } from "@/routes";

export const metadata = { title: copy.categories.title };

export default async function Page() {
  const user = await requireUser();
  const { categories, canEdit } = await loadCategoryPage(user.id);
  // A person is in at most one page of groups (the limit equals the page size).
  const { groups } = await listGroups(getDb(), user.id, systemClock.now());
  return (
    <Screen>
      <PageHeader title={copy.categories.title} back={routes.settings} />
      <div className="px-page flex flex-1 flex-col gap-3 pb-8">
        <CategoryManager categories={categories} canEdit={canEdit} />
        {groups.length > 0 && (
          <>
            <SectionTitle>{copy.categories.groupsTitle}</SectionTitle>
            <Card>
              {groups.map((group) => (
                <ListRow
                  key={group.id}
                  icon={group.kind === "duo" ? Heart : Users}
                  title={group.kind === "duo" ? copy.settings.myPerson : group.name}
                  value={
                    group.role === "owner" || group.kind === "duo"
                      ? copy.categories.canChange
                      : copy.categories.viewOnly
                  }
                  href={routes.groupCategories(group.id)}
                />
              ))}
            </Card>
          </>
        )}
      </div>
    </Screen>
  );
}
