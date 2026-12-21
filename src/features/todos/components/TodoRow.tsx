"use client";

import { GripVertical } from "lucide-react";

import { iconSize } from "@/components/ui/icon-size";
import { useSortableRow } from "@/components/ui/Sortable";
import { copy } from "@/copy";
import { cn } from "@/lib/cn";

import type { TodoView } from "../server/service";
import { TodoCheck } from "./TodoCheck";

type Props = { todo: TodoView; onToggle: () => void; onEdit: () => void };

/** One to-do. The title opens the edit sheet; the grip is the only part that starts a drag. */
export function TodoRow({ todo, onToggle, onEdit }: Props) {
  const { rowRef, rowStyle, isDragging, handleRef, handleProps } = useSortableRow(todo.id);
  return (
    <li
      ref={rowRef}
      style={rowStyle}
      className={cn(
        "min-h-todo-row bg-surface relative flex items-center gap-3 pr-1 pl-3.5",
        isDragging && "bg-surface-soft z-10",
      )}
    >
      <TodoCheck
        checked={todo.done}
        label={todo.done ? copy.todos.markNotDone(todo.title) : copy.todos.markDone(todo.title)}
        onToggle={onToggle}
      />
      <button
        type="button"
        onClick={onEdit}
        aria-label={copy.todos.edit(todo.title)}
        className="min-h-touch flex min-w-0 flex-1 items-center gap-2 text-left"
      >
        <span
          className={cn(
            "text-row min-w-0 flex-1 font-bold break-words",
            todo.done && "text-text-muted line-through",
          )}
        >
          {todo.title}
        </span>
        {todo.carriedDays > 0 && !todo.done && (
          <span className="bg-warning-soft text-warning-text text-meta rounded-full px-2.5 py-1 font-extrabold whitespace-nowrap">
            {copy.todos.fromDaysAgo(todo.carriedDays)}
          </span>
        )}
      </button>
      <button
        type="button"
        ref={handleRef}
        aria-label={copy.todos.reorder(todo.title)}
        className="text-text-faint flex size-11 w-9 flex-none cursor-grab touch-none items-center justify-center"
        {...handleProps}
      >
        <GripVertical size={iconSize.sm} aria-hidden />
      </button>
    </li>
  );
}
