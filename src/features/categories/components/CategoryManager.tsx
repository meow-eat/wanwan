"use client";

import { arrayMove } from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { iconSize } from "@/components/ui/icon-size";
import { config } from "@/config";
import { copy } from "@/copy";
import { api, type ApiError, errorMessage } from "@/lib/api-client";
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
  // What is on screen. A drop shows at once and is sent after; the server's list replaces it.
  const [items, setItems] = useState(categories);
  const [seen, setSeen] = useState(categories);
  if (categories !== seen) {
    setSeen(categories);
    setItems(categories);
  }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function move(from: number, to: number) {
    if (busy) return;
    const next = arrayMove(items, from, to);
    setItems(next);
    setBusy(true);
    const result = await api(apiRoutes.categoriesOrder, "PUT", {
      groupId,
      ids: next.map((category) => category.id),
    });
    setBusy(false);
    setError(result.ok ? null : result.error);
    // On failure the server's list comes back and replaces the guess.
    if (!result.ok) setItems(categories);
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
        onDrop={move}
      />
      {canEdit && !isFull && (
        <Link
          href={newHref}
          className="rounded-field border-border-dashed text-text-muted min-h-touch text-body flex items-center justify-center gap-2 border-2 border-dashed font-extrabold"
        >
          <Plus size={iconSize.xs} aria-hidden />
          {copy.categories.newTitle}
        </Link>
      )}
      {canEdit && isFull && <p className="text-text-muted text-body">{copy.categories.full}</p>}
    </>
  );
}
