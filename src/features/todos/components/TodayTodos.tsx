"use client";

import Link from "next/link";
import { useState } from "react";

import { AddRow } from "@/components/ui/AddRow";
import { Button, buttonClass } from "@/components/ui/Button";
import { SectionTitle } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { SortableList } from "@/components/ui/Sortable";
import { copy } from "@/copy";
import { routes } from "@/routes";

import type { TodoView } from "../server/service";
import { TodoRow } from "./TodoRow";
import { TodoSheet, type TodoSheetState } from "./TodoSheet";
import { useTodoList } from "./use-todo-list";

type Props = {
  todos: TodoView[];
  today: string;
  /** Nothing else is planned today either: the whole page shows "A clear day". */
  clearDay: boolean;
};

function ClearDay({ onAdd }: { onAdd: () => void }) {
  return (
    <EmptyState
      heading="h2"
      mascot="checklist"
      title={copy.today.emptyTitle}
      body={copy.today.emptyBody}
    >
      <div className="flex justify-center gap-2.5">
        <Button variant="secondary" compact onClick={onAdd}>
          {copy.todos.addRow}
        </Button>
        <Link href={routes.newEvent} className={buttonClass("primary", undefined, true)}>
          {copy.today.addEvent}
        </Link>
      </div>
    </EmptyState>
  );
}

/** The to-do part of Today: the list, drag to reorder, and the sheet to add or edit one. */
export function TodayTodos({ todos: initial, today, clearDay }: Props) {
  const { todos, toggle, move } = useTodoList(initial, today);
  const [sheet, setSheet] = useState<TodoSheetState>(null);
  const add = () => setSheet({ kind: "add" });

  if (clearDay && todos.length === 0) {
    return (
      <>
        <ClearDay onAdd={add} />
        <TodoSheet state={sheet} today={today} onClose={() => setSheet(null)} />
      </>
    );
  }

  const done = todos.filter((todo) => todo.done).length;
  return (
    <section className="px-page">
      <SectionTitle tight>
        {todos.length === 0 ? copy.today.todoTitle : copy.today.todoProgress(done, todos.length)}
      </SectionTitle>
      {todos.length > 0 && (
        <SortableList id="todos" ids={todos.map((todo) => todo.id)} onMove={move}>
          <ul
            aria-label={copy.todos.listLabel}
            className="rounded-slot border-border bg-surface divide-border mb-2.5 divide-y overflow-hidden border"
          >
            {todos.map((todo) => (
              <TodoRow
                key={todo.id}
                todo={todo}
                onToggle={() => toggle(todo.id)}
                onEdit={() => setSheet({ kind: "edit", todo })}
              />
            ))}
          </ul>
        </SortableList>
      )}
      <AddRow variant="inline" onClick={add}>
        {copy.todos.addRow}
      </AddRow>
      <TodoSheet state={sheet} today={today} onClose={() => setSheet(null)} />
    </section>
  );
}
