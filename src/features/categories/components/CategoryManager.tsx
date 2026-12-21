"use client";

import { useRouter } from "next/navigation";

import { AddRow } from "@/components/ui/AddRow";
import { Alert } from "@/components/ui/Alert";
import { config } from "@/config";
import { copy } from "@/copy";
import { api, errorMessage } from "@/lib/api-client";
import { useOrderedList } from "@/lib/use-ordered-list";
import { apiRoutes, routes } from "@/routes";

import type { CategoryItem } from "./CategoryList";
import { CategoryList } from "./CategoryList";

type Props = {
  categories: CategoryItem[];
  canEdit: boolean;
  /** Missing means the person's own categories. */
  groupId?: string;
};

export function CategoryManager({ categories, canEdit, groupId }: Props) {
  const router = useRouter();
  const { items, move, error } = useOrderedList(categories, (ids) =>
    api(apiRoutes.categoriesOrder, "PUT", { groupId, ids }),
  );
  async function onDrop(from: number, to: number) {
    await move(from, to);
    router.refresh();
  }

  const isFull = items.length >= config.category.maxPerOwner;
  const message = error ? errorMessage(error) : undefined;
  const newHref = groupId ? routes.groupNewCategory(groupId) : routes.newCategory;
  return (
    <>
      <p className="text-text-muted text-small px-1.5">
        {groupId ? copy.categories.hintGroup : copy.categories.hintMine}
      </p>
      {message && <Alert>{message}</Alert>}
      <CategoryList
        categories={items}
        canEdit={canEdit}
        hrefFor={(category) =>
          groupId ? routes.groupCategory(groupId, category.id) : routes.category(category.id)
        }
        onDrop={onDrop}
      />
      {canEdit && !isFull && <AddRow href={newHref}>{copy.categories.newTitle}</AddRow>}
      {canEdit && isFull && <p className="text-text-muted text-body">{copy.categories.full}</p>}
    </>
  );
}
