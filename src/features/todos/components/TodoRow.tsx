"use client";

import { GripVertical, List } from "lucide-react";
import Link from "next/link";

import { Chip } from "@/components/ui/Chip";
import { iconSize } from "@/components/ui/icon-size";
import { useSortableRow } from "@/components/ui/Sortable";
import { copy } from "@/copy";
import { cn } from "@/lib/cn";
import { routes } from "@/routes";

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
        // The name has to hold all the words on the button, or a screen reader skips the detail.
        aria-label={[copy.todos.edit(todo.title), todo.detail].filter(Boolean).join(" ")}
        className="min-h-touch flex min-w-0 flex-1 items-center gap-2 text-left"
      >
        <span className="min-w-0 flex-1 break-words">
          <span
            className={cn("text-row block font-bold", todo.done && "text-text-muted line-through")}
          >
            {todo.title}
          </span>
          {todo.detail && " "}
          {todo.detail && <span className="text-text-muted text-meta block">{todo.detail}</span>}
        </span>
        {todo.carriedDays > 0 && !todo.done && (
          <Chip tone="warning">{copy.todos.fromDaysAgo(todo.carriedDays)}</Chip>
        )}
      </button>
      {todo.plan && (
        // Beside the title button, not inside it: a link cannot sit in a button.
        <Link href={routes.plan(todo.plan.id)} className="min-h-touch flex items-center">
          <Chip tone="plan">
            <List size={iconSize.xs} aria-hidden />
            <span className="max-w-24 truncate">{todo.plan.title}</span>
          </Chip>
        </Link>
      )}
      <button
        type="button"
        ref={handleRef}
        aria-label={copy.todos.reorder(todo.title)}
        className="text-text-faint flex size-11 flex-none cursor-grab touch-none items-center justify-center"
        {...handleProps}
      >
        <GripVertical size={iconSize.sm} aria-hidden />
      </button>
    </li>
  );
}
