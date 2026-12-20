import { ArrowDown, ArrowUp, Pencil } from "lucide-react";

import { Card } from "@/components/ui/Card";
import { iconSize } from "@/components/ui/icon-size";
import { IconButton } from "@/components/ui/IconButton";
import { copy } from "@/copy";
import type { CategoryColor } from "@/domain/enums";

import { CategoryIcon } from "./CategoryIcon";
import type { EditableCategory } from "./EditCategorySheet";

export type CategoryItem = EditableCategory & { itemCount: number };

type Props = {
  categories: CategoryItem[];
  canEdit: boolean;
  busy: boolean;
  onEdit: (category: CategoryItem) => void;
  onMove: (index: number, by: -1 | 1) => void;
};

/** Up and down buttons rather than dragging: they work with a keyboard and a screen reader. */
export function CategoryList({ categories, canEdit, busy, onEdit, onMove }: Props) {
  const t = copy.categories;
  if (categories.length === 0) {
    return (
      <p className="text-text-muted text-body py-6 text-center">
        {canEdit ? t.empty : t.emptyReadOnly}
      </p>
    );
  }
  return (
    <Card>
      <ul aria-label={t.listLabel}>
        {categories.map((category, index) => (
          <li
            key={category.id}
            className="border-divider flex min-h-row-min items-center gap-3 px-3.5 py-2 not-first:border-t"
          >
            <CategoryIcon color={category.color as CategoryColor} />
            <span className="min-w-0 flex-1">
              <b className="text-row block font-bold break-words">{category.name}</b>
              <span className="text-text-muted text-meta">{t.items(category.itemCount)}</span>
            </span>
            {canEdit && (
              <span className="flex flex-none gap-1.5">
                <IconButton
                  label={t.moveUp(category.name)}
                  disabled={busy || index === 0}
                  onClick={() => onMove(index, -1)}
                >
                  <ArrowUp size={iconSize.sm} aria-hidden />
                </IconButton>
                <IconButton
                  label={t.moveDown(category.name)}
                  disabled={busy || index === categories.length - 1}
                  onClick={() => onMove(index, 1)}
                >
                  <ArrowDown size={iconSize.sm} aria-hidden />
                </IconButton>
                <IconButton label={t.editNamed(category.name)} onClick={() => onEdit(category)}>
                  <Pencil size={iconSize.sm} aria-hidden />
                </IconButton>
              </span>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
