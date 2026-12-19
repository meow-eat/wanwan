"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { api, type ApiError } from "@/lib/api-client";

export function useGroupRequest<T>(
  path: string,
  method: "POST" | "DELETE",

  { leavesPage = false, body }: { leavesPage?: boolean; body?: unknown } = {},
) {
  const router = useRouter();
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(onDone: (data: T) => void) {
    setBusy(true);
    const result = await api<T>(path, method, body);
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
