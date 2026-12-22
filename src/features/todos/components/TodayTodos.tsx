"use client";

import { List } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { AddRow } from "@/components/ui/AddRow";
import { Button, buttonClass } from "@/components/ui/Button";
import { SectionTitle } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { iconSize } from "@/components/ui/icon-size";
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
  /** The day listed, when it is not today (the calendar's Day view). */
  day?: string;
  /** Inside a sheet, which already has the padding and the title. */
  inSheet?: boolean;
  /** Nothing else is planned today either: the whole page shows "A clear day". */
  clearDay: boolean;
};

function PlansLink() {
  return (
    <Link
      href={routes.plans}
      className="text-accent text-body min-h-touch -mb-2 flex items-center font-extrabold"
    >
      {copy.plans.link}
    </Link>
  );
}

function ClearDay({ onAdd, isToday }: { onAdd: () => void; isToday: boolean }) {
  return (
    <EmptyState
      heading="h2"
      mascot="checklist"
      title={copy.today.emptyTitle}
      body={isToday ? copy.today.emptyBody : copy.today.emptyBodyOtherDay}
    >
      <div className="flex flex-wrap justify-center gap-2.5">
        <Button variant="secondary" compact onClick={onAdd}>
          {copy.todos.addRow}
        </Button>
        <Link href={routes.newEvent} className={buttonClass("primary", undefined, true)}>
          {copy.today.addEvent}
        </Link>
        <Link href={routes.newPlan} className={buttonClass("secondary", undefined, true)}>
          <List size={iconSize.sm} aria-hidden />
          {copy.today.startPlan}
        </Link>
      </div>
    </EmptyState>
  );
}

/** The to-dos of a day: the list, drag to reorder, and the sheet to add or edit one. */
export function TodayTodos({ todos: initial, today, day = today, inSheet, clearDay }: Props) {
  const { todos, toggle, move } = useTodoList(initial, day);
  const [sheet, setSheet] = useState<TodoSheetState>(null);
  const add = () => setSheet({ kind: "add" });

  if (clearDay && todos.length === 0) {
    return (
      <>
        <ClearDay onAdd={add} isToday={day === today} />
        <TodoSheet state={sheet} today={today} day={day} onClose={() => setSheet(null)} />
      </>
    );
  }

  const done = todos.filter((todo) => todo.done).length;
  return (
    <section className={inSheet ? undefined : "px-page"}>
      {!inSheet && (
        <div className="flex items-end justify-between">
          <SectionTitle tight>
            {todos.length === 0
              ? copy.today.todoTitle
              : copy.today.todoProgress(done, todos.length)}
          </SectionTitle>
          <PlansLink />
        </div>
      )}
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
      {day >= today && (
        <AddRow variant="inline" onClick={add}>
          {copy.todos.addRow}
        </AddRow>
      )}
      <TodoSheet state={sheet} today={today} day={day} onClose={() => setSheet(null)} />
    </section>
  );
}
