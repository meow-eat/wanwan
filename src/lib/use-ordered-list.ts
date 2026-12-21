"use client";

import { arrayMove } from "@dnd-kit/sortable";
import { useState } from "react";

import type { ApiError, ApiResult } from "./api-client";

/**
 * A list that comes from the server and can be reordered. A drop shows at once and is saved after;
 * if the save fails the server's list comes back and `error` says why. A new list from the server
 * replaces what is shown (React's way to reset state when props change).
 */
export function useOrderedList<T extends { id: string }>(
  fromServer: T[],
  save: (ids: string[]) => Promise<ApiResult<unknown>>,
  onError?: (error: ApiError) => void,
) {
  const [items, setItems] = useState(fromServer);
  const [seen, setSeen] = useState(fromServer);
  if (seen !== fromServer) {
    setSeen(fromServer);
    setItems(fromServer);
  }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  /** Returns whether it was saved; a second drop while one is being saved is ignored. */
  async function move(from: number, to: number) {
    if (busy) return false;
    const before = items;
    setItems(arrayMove(before, from, to));
    setBusy(true);
    const result = await save(arrayMove(before, from, to).map((item) => item.id));
    setBusy(false);
    setError(result.ok ? null : result.error);
    if (!result.ok) {
      setItems(before);
      onError?.(result.error);
    }
    return result.ok;
  }

  return { items, setItems, move, error };
}
