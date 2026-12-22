"use client";

import { GripVertical } from "lucide-react";
import Link from "next/link";

import { iconSize } from "@/components/ui/icon-size";
import { useSortableRow } from "@/components/ui/Sortable";
import { copy } from "@/copy";
import { cn } from "@/lib/cn";

import { usageLine } from "../usage";
import { CategoryIcon } from "./CategoryIcon";
import type { CategoryItem } from "./CategoryList";

type Props = { category: CategoryItem; canEdit: boolean; href: string };

const rowBody = "flex min-h-row-min min-w-0 flex-1 items-center gap-3 py-2 pl-3.5 text-left";

/** The row opens the edit page. The grip is the only part that starts a drag. */
export function CategoryRow({ category, canEdit, href }: Props) {
  const { rowRef, rowStyle, isDragging, handleRef, handleProps } = useSortableRow(
    category.id,
    !canEdit,
  );
  const body = (
    <>
      <CategoryIcon color={category.color} />
      <b className="text-row min-w-0 flex-1 font-bold break-words">{category.name}</b>
      <span className="text-text-muted text-meta flex-none">{usageLine(category)}</span>
    </>
  );
  return (
    <li
      ref={rowRef}
      style={rowStyle}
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
          ref={handleRef}
          aria-label={copy.categories.reorder(category.name)}
          className="size-touch text-text-faint flex flex-none cursor-grab touch-none items-center justify-center"
          {...handleProps}
        >
          <GripVertical size={iconSize.md} aria-hidden />
        </button>
      )}
    </li>
  );
}
