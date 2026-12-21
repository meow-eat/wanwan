"use client";

import { useState } from "react";

import { useApiForm } from "@/lib/use-api-form";
import { apiRoutes } from "@/routes";

import type { TodoView } from "../server/service";

export type TodoSaved = { todo: TodoView; created: boolean };

/** The fields of the add and edit sheet, and the save. The title is read from the form itself. */
export function useTodoForm(
  existing: TodoView | undefined,
  today: string,
  onSaved: (saved: TodoSaved) => void,
) {
  const [date, setDate] = useState(existing?.date ?? today);
  const form = useApiForm<{ todo: TodoView }>({
    path: existing ? apiRoutes.todo(existing.id) : apiRoutes.todos,
    method: existing ? "PATCH" : "POST",
    extra: () => ({ date }),
    onSuccess: ({ todo }) => onSaved({ todo, created: !existing }),
  });
  return { ...form, date, setDate };
}
