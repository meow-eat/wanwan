"use client";

import { useRouter } from "next/navigation";

import { useToast } from "@/components/ui/ToastProvider";
import { copy } from "@/copy";
import { api, errorMessage } from "@/lib/api-client";
import { useOrderedList } from "@/lib/use-ordered-list";
import { apiRoutes } from "@/routes";

import type { TodoView } from "../server/service";

/**
 * The to-dos of today as the screen shows them. Ticking and reordering show at once and are saved
 * after, then the page is read again; if the server refuses, the list goes back first. Adding, editing and deleting
 * are done by the sheet, which refreshes the page.
 */
export function useTodoList(fromServer: TodoView[], today: string) {
  const router = useRouter();
  const toast = useToast();
  const {
    items,
    setItems,
    move: moveItem,
  } = useOrderedList(
    fromServer,
    (ids) => api(apiRoutes.todosOrder, "PUT", { date: today, ids }),
    (error) => {
      toast(errorMessage(error) ?? copy.todos.loadFailed);
      router.refresh();
    },
  );

  async function toggle(id: string) {
    const before = items;
    const todo = before.find((item) => item.id === id);
    if (!todo) return;
    const done = !todo.done;
    setItems(before.map((item) => (item.id === id ? { ...item, done } : item)));
    const result = await api(apiRoutes.todo(id), "PATCH", { done });
    // Read again so what was drawn from the server (the calendar card, a sheet reopened) agrees.
    if (result.ok) return router.refresh();
    setItems(before);
    toast(errorMessage(result.error) ?? copy.todos.loadFailed);
    router.refresh();
  }

  async function move(from: number, to: number) {
    if (await moveItem(from, to)) router.refresh();
  }

  return { todos: items, toggle, move };
}
