"use client";

import { useState } from "react";

import { type ApiError, type ApiResult, errorMessage } from "./api-client";

/**
 * One button that calls the API: `busy` while it runs, the error if it fails. On success it stays
 * busy, because the next screen is loading and a second tap must not repeat the call.
 */
export function useApiAction() {
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);

  async function run<T>(
    call: () => Promise<ApiResult<T>>,
    onDone: (data: T) => void,
    onFail?: (error: ApiError) => void,
  ) {
    setBusy(true);
    const result = await call();
    if (result.ok) return onDone(result.data);
    setBusy(false);
    setError(result.error);
    onFail?.(result.error);
  }

  const clear = () => setError(null);

  return { run, clear, busy, error, message: error ? errorMessage(error) : undefined };
}
