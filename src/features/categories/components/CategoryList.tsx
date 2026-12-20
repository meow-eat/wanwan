"use client";

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";

import { Card } from "@/components/ui/Card";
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

/** A few pixels of movement before a drag starts, so a tap on a row is still a tap. */
const dragStartDistance = 6;

export function CategoryList({ categories, canEdit, hrefFor, onDrop }: Props) {
  const t = copy.categories;
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: dragStartDistance } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  if (categories.length === 0) {
    return (
      <p className="text-text-muted text-body py-6 text-center">
        {canEdit ? t.empty : t.emptyReadOnly}
      </p>
    );
  }
  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const ids = categories.map((category) => category.id);
    onDrop(ids.indexOf(String(active.id)), ids.indexOf(String(over.id)));
  }
  return (
    // A fixed id keeps the generated aria ids the same on the server and in the browser.
    <DndContext
      id="categories"
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
    >
      <SortableContext items={categories} strategy={verticalListSortingStrategy}>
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
      </SortableContext>
    </DndContext>
  );
}
