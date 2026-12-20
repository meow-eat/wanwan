"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import Link from "next/link";

import { iconSize } from "@/components/ui/icon-size";
import { copy } from "@/copy";
import { cn } from "@/lib/cn";

import { usageLine } from "../usage";
import { CategoryIcon } from "./CategoryIcon";
import type { CategoryItem } from "./CategoryList";

type Props = { category: CategoryItem; canEdit: boolean; href: string };

const rowBody = "flex min-h-row-min min-w-0 flex-1 items-center gap-3 py-2 pl-3.5 text-left";

/**
 * The row opens the edit page. The grip is the only part that starts a drag, with its own
 * `touch-action: none`, so the rest of the row still scrolls the page on a phone.
 */
export function CategoryRow({ category, canEdit, href }: Props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: category.id, disabled: !canEdit });
  const body = (
    <>
      <CategoryIcon color={category.color} />
      <b className="text-row min-w-0 flex-1 font-bold break-words">{category.name}</b>
      <span className="text-text-muted text-meta flex-none">{usageLine(category)}</span>
    </>
  );
  return (
    <li
      ref={setNodeRef}
      // Up and down only: the list never moves sideways.
      style={{ transform: CSS.Transform.toString(transform && { ...transform, x: 0 }), transition }}
      className={cn(
        "border-divider bg-surface relative flex min-h-row-min items-center not-first:border-t",
        isDragging && "border-border z-10 border",
      )}
    >
      {canEdit ? (
        <Link href={href} className={rowBody}>
          {body}
        </Link>
      ) : (
        <div className={cn(rowBody, "pr-3.5")}>{body}</div>
      )}
      {canEdit && (
        <button
          type="button"
          ref={setActivatorNodeRef}
          aria-label={copy.categories.reorder(category.name)}
          className="size-touch text-text-faint flex flex-none cursor-grab touch-none items-center justify-center"
          {...attributes}
          {...listeners}
        >
          <GripVertical size={iconSize.md} aria-hidden />
        </button>
      )}
    </li>
  );
}
