"use client";

import { Card } from "@/components/ui/Card";
import { SortableList } from "@/components/ui/Sortable";
import { copy } from "@/copy";
import type { CategoryColor } from "@/domain/enums";

import { CategoryRow } from "./CategoryRow";

export type CategoryItem = {
  id: string;
  name: string;
  color: CategoryColor;
  wishCount: number;
  eventCount: number;
};

type Props = {
  categories: CategoryItem[];
  canEdit: boolean;
  /** Where a row leads: its edit page. */
  hrefFor: (category: CategoryItem) => string;
  /** Called with the ids' new order after a drop. */
  onDrop: (from: number, to: number) => void;
};

export function CategoryList({ categories, canEdit, hrefFor, onDrop }: Props) {
  const t = copy.categories;
  if (categories.length === 0) {
    return (
      <p className="text-text-muted text-body py-6 text-center">
        {canEdit ? t.empty : t.emptyReadOnly}
      </p>
    );
  }
  return (
    <SortableList id="categories" ids={categories.map((category) => category.id)} onMove={onDrop}>
      <Card>
        <ul aria-label={t.listLabel}>
          {categories.map((category) => (
            <CategoryRow
              key={category.id}
              category={category}
              canEdit={canEdit}
              href={hrefFor(category)}
            />
          ))}
        </ul>
      </Card>
    </SortableList>
  );
}
