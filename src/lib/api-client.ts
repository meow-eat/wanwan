import { copy } from "@/copy";

import type { ErrorCode, ErrorDetails } from "./errors";

export type ApiError = ErrorDetails & { code: ErrorCode | "NETWORK" };
export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

export async function api<T = unknown>(
  path: string,
  method: "POST" | "PATCH" | "DELETE",
  body: unknown = {},
): Promise<ApiResult<T>> {
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    return { ok: false, error: { code: "NETWORK" } };
  }
  // A proxy can answer with a page that is not JSON; that is a server fault, not a lost connection.
  const json: { error?: ApiError } | null = await response.json().catch(() => null);
  // Every endpoint answers with a JSON body, so `json` is never null here.
  if (response.ok) return { ok: true, data: json as T };
  return { ok: false, error: json?.error ?? { code: "INTERNAL" } };
}

/** These errors are shown next to a field, so there is no banner text. */
const shownOnField = new Set<ApiError["code"]>(["VALIDATION", "BAD_PASSWORD", "USERNAME_TAKEN"]);

const messageFor: Partial<Record<ApiError["code"], (error: ApiError) => string>> = {
  BAD_CREDENTIALS: (error) => copy.errors.badCredentials(error.attemptsLeft ?? 0),
  BAD_RECOVERY: () => copy.errors.badRecovery,
  RATE_LIMITED: (error) => copy.errors.rateLimited(error.retryAfterMinutes ?? 1),
  GROUP_LIMIT: () => copy.errors.groupLimit,
  CONFLICT: () => copy.errors.conflict,
  GROUP_FULL: () => copy.errors.groupFull,
  INVITE_UNAVAILABLE: () => copy.errors.inviteUnavailable,
  GROUP_ARCHIVED: () => copy.errors.groupArchived,
  NOT_OWNER: () => copy.errors.notOwner,
  BOT_CHECK_FAILED: () => copy.errors.botCheck,
  NETWORK: () => copy.errors.network,
};

/** Text for errors that are not tied to one field. */
export function errorMessage(error: ApiError): string | undefined {
  if (shownOnField.has(error.code)) return undefined;
  return messageFor[error.code]?.(error) ?? copy.errors.generic;
}

export function fieldMessage(error: ApiError | null, field: string): string | undefined {
  const key = error?.fields?.[field];
  if (!key) return undefined;
  return copy.fieldErrors[key] ?? copy.fieldErrors.invalid;
}
