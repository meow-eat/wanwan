"use client";

import { useState } from "react";
import { useApiForm } from "@/lib/use-api-form";

/** A form guarded by Turnstile: after a failure the widget is reset for a fresh token. */
export function useAuthForm<T>(options: Parameters<typeof useApiForm<T>>[0]) {
  const [resetKey, setResetKey] = useState(0);
  const form = useApiForm<T>({ ...options, onError: () => setResetKey((k) => k + 1) });
  return { ...form, resetKey };
}
