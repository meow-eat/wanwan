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
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { ReactNode } from "react";

/** A few pixels of movement before a drag starts, so a tap on a row is still a tap. */
const dragStartDistance = 6;

type ListProps = {
  /** A fixed id keeps the generated aria ids the same on the server and in the browser. */
  id: string;
  ids: readonly string[];
  /** Called with the old and the new place after a drop. */
  onMove: (from: number, to: number) => void;
  children: ReactNode;
};

/**
 * Drag to reorder a vertical list, by pointer or keyboard (Space to pick up, arrows, Space to drop;
 * dnd-kit announces it). Rows use `useSortableRow`. One wrapper for every list that can be reordered.
 */
export function SortableList({ id, ids, onMove, children }: ListProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: dragStartDistance } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    onMove(ids.indexOf(String(active.id)), ids.indexOf(String(over.id)));
  }
  return (
    <DndContext id={id} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={[...ids]} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  );
}

/**
 * What a row needs to be sortable. The handle is the only part that starts a drag, with its own
 * `touch-action: none`, so the rest of the row still scrolls the page on a phone.
 */
export function useSortableRow(id: string, disabled = false) {
  const sortable = useSortable({ id, disabled });
  return {
    rowRef: sortable.setNodeRef,
    // Up and down only: the list never moves sideways.
    rowStyle: {
      transform: CSS.Transform.toString(sortable.transform && { ...sortable.transform, x: 0 }),
      transition: sortable.transition,
    },
    isDragging: sortable.isDragging,
    handleRef: sortable.setActivatorNodeRef,
    handleProps: { ...sortable.attributes, ...sortable.listeners },
  };
}
