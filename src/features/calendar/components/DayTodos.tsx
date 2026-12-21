"use client";

import { ChevronRight, List } from "lucide-react";
import { useState } from "react";

import { iconSize } from "@/components/ui/icon-size";
import { Sheet } from "@/components/ui/Sheet";
import { copy } from "@/copy";
import type { PlainDate } from "@/domain/plain-date";
import { formatPlainDay } from "@/features/events/format";
import { TodayTodos } from "@/features/todos/components/TodayTodos";
import type { TodoView } from "@/features/todos/server/service";

type Props = { todos: TodoView[]; day: PlainDate; today: PlainDate };

/** The to-do card of the Day view; it opens that day's list to tick, add and edit. */
export function DayTodos({ todos, day, today }: Props) {
  const [open, setOpen] = useState(false);
  // A past day with nothing on it has nothing to read, and nothing can be added to it.
  if (todos.length === 0 && day < today) return null;
  const done = todos.filter((todo) => todo.done).length;
  return (
    <div className="px-page mt-2.5">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="border-border bg-surface text-body flex min-h-touch w-full items-center gap-2.5 rounded-[16px] border px-3.5 py-2.5 text-left font-bold"
      >
        <List size={iconSize.sm} aria-hidden className="text-info-text" />
        <span className="flex-1">
          {todos.length === 0 ? copy.todos.addRow : copy.calendar.todoCard(done, todos.length)}
        </span>
        <ChevronRight size={iconSize.sm} aria-hidden className="text-text-faint" />
      </button>
      {open && (
        <Sheet
          open
          onClose={() => setOpen(false)}
          title={copy.calendar.todoSheetTitle(formatPlainDay(day, today))}
        >
          <TodayTodos todos={todos} today={today} day={day} inSheet clearDay={false} />
        </Sheet>
      )}
    </div>
  );
}
