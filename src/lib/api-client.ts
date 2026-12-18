import { copy } from "@/copy";
import type { ErrorCode, ErrorDetails } from "./errors";

export type ApiError = ErrorDetails & { code: ErrorCode | "NETWORK" };
export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

export async function api<T = unknown>(
  path: string,
  method: "POST" | "PATCH",
  body: unknown = {},
): Promise<ApiResult<T>> {
  try {
    const response = await fetch(path, {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await response.json();
    return response.ok ? { ok: true, data: json as T } : { ok: false, error: json.error };
  } catch {
    return { ok: false, error: { code: "NETWORK" } };
  }
}

/** Text for errors that are not tied to one field. */
export function errorMessage(error: ApiError): string | undefined {
  switch (error.code) {
    case "VALIDATION":
    case "BAD_PASSWORD":
    case "USERNAME_TAKEN":
      return undefined;
    case "BAD_CREDENTIALS":
      return copy.errors.badCredentials(error.attemptsLeft ?? 0);
    case "BAD_RECOVERY":
      return copy.errors.badRecovery;
    case "RATE_LIMITED":
      return copy.errors.rateLimited(error.retryAfterMinutes ?? 1);
    case "GROUP_LIMIT":
      return copy.errors.groupLimit;
    case "NOT_OWNER":
      return copy.errors.notOwner;
    case "BOT_CHECK_FAILED":
      return copy.errors.botCheck;
    case "NETWORK":
      return copy.errors.network;
    default:
      return copy.errors.generic;
  }
}

export function fieldMessage(error: ApiError | null, field: string): string | undefined {
  const key = error?.fields?.[field];
  if (!key) return undefined;
  const messages: Record<string, string> = copy.fieldErrors;
  return messages[key] ?? copy.fieldErrors.invalid;
}
