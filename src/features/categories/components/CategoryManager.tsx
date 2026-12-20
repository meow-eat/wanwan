"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { api, type ApiError, errorMessage } from "@/lib/api-client";
import { apiRoutes } from "@/routes";

import { type CategoryItem, CategoryList } from "./CategoryList";
import { EditCategorySheet } from "./EditCategorySheet";
import { NewCategoryForm } from "./NewCategoryForm";

type Props = {
  categories: CategoryItem[];
  canEdit: boolean;
  /** Missing means the person's own categories. */
  groupId?: string;
};

export function CategoryManager({ categories, canEdit, groupId }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState<CategoryItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function move(index: number, by: -1 | 1) {
    const ids = categories.map((category) => category.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(index + by, 0, moved!);
    setBusy(true);
    const result = await api(apiRoutes.categoriesOrder, "PUT", { groupId, ids });
    setBusy(false);
    setError(result.ok ? null : result.error);
    router.refresh();
  }

  const message = error ? errorMessage(error) : undefined;
  return (
    <>
      {message && <Alert>{message}</Alert>}
      <CategoryList
        categories={categories}
        canEdit={canEdit}
        busy={busy}
        onEdit={setEditing}
        onMove={move}
      />
      {canEdit && <NewCategoryForm groupId={groupId} />}
      <EditCategorySheet category={editing} onClose={() => setEditing(null)} />
    </>
  );
}
