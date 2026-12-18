"use client";

import { type FormEvent, useState } from "react";

import { api, type ApiError } from "./api-client";

export type ApiFormOptions<T> = {
  path: string;
  method?: "POST" | "PATCH";
  /** Extra values sent along with the form fields. */
  extra?: () => Record<string, unknown>;
  onSuccess: (data: T, form: HTMLFormElement) => void;
  onError?: () => void;
};

export function useApiForm<T>({
  path,
  method = "POST",
  extra,
  onSuccess,
  onError,
}: ApiFormOptions<T>) {
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    const body = { ...Object.fromEntries(new FormData(form)), ...extra?.() };
    const result = await api<T>(path, method, body);
    setBusy(false);
    if (result.ok) {
      setError(null);
      onSuccess(result.data, form);
    } else {
      setError(result.error);
      onError?.();
    }
  }

  return { onSubmit, error, busy };
}
