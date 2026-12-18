"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { api, type ApiError } from "@/lib/api-client";

/** One request on a group (leave, delete, restore), then the page data is fetched again. */
export function useGroupRequest<T>(
  path: string,
  method: "POST" | "DELETE",
  /** True when `onDone` navigates away: refreshing the page being left would show its 404. */
  { leavesPage = false }: { leavesPage?: boolean } = {},
) {
  const router = useRouter();
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(onDone: (data: T) => void) {
    setBusy(true);
    const result = await api<T>(path, method);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    onDone(result.data);
    if (!leavesPage) router.refresh();
  }

  return { run, error, busy, clearError: () => setError(null) };
}
