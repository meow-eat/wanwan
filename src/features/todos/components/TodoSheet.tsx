"use client";

import { useRouter } from "next/navigation";

import { Sheet } from "@/components/ui/Sheet";
import { useToast } from "@/components/ui/ToastProvider";
import { copy } from "@/copy";
import { formatPlainDay } from "@/features/events/format";

import type { TodoView } from "../server/service";
import { TodoForm } from "./TodoForm";
import type { TodoSaved } from "./use-todo-form";

export type TodoSheetState = { kind: "add" } | { kind: "edit"; todo: TodoView } | null;

type Props = {
  state: TodoSheetState;
  today: string;
  /** The day of the list the sheet was opened from. */
  day: string;
  onClose: () => void;
};

/**
 * The add and edit sheet over Today. It is mounted only while open, so each opening starts with a
 * fresh form. After a save the page is read again, so the list and the counts are the server's.
 */
export function TodoSheet({ state, today, day, onClose }: Props) {
  const router = useRouter();
  const toast = useToast();
  if (!state) return null;
  const existing = state.kind === "edit" ? state.todo : undefined;

  function finish() {
    onClose();
    router.refresh();
  }

  function saved({ todo, created }: TodoSaved) {
    // On another day it is not in today's list, so say where it went.
    if (todo.date !== day && created) toast(copy.todos.addedFor(formatPlainDay(todo.date, today)));
    finish();
  }

  return (
    <Sheet open onClose={onClose} title={existing ? copy.todos.editTitle : copy.todos.newTitle}>
      <TodoForm existing={existing} today={today} day={day} onSaved={saved} onDeleted={finish} />
    </Sheet>
  );
}
