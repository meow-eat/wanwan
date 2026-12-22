import { copy } from "@/copy";

import type { ErrorCode, ErrorDetails } from "./errors";
import { formatPlainMonthDay } from "./format-plain-date";

export type ApiError = ErrorDetails & { code: ErrorCode | "NETWORK" };
export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

async function send<T>(path: string, init: RequestInit): Promise<ApiResult<T>> {
  let response: Response;
  try {
    response = await fetch(path, init);
  } catch {
    return { ok: false, error: { code: "NETWORK" } };
  }

  const json: { error?: ApiError } | null = await response.json().catch(() => null);

  if (response.ok) return { ok: true, data: json as T };
  return { ok: false, error: json?.error ?? { code: "INTERNAL" } };
}

export function api<T = unknown>(
  path: string,
  method: "POST" | "PATCH" | "PUT" | "DELETE",
  body: unknown = {},
): Promise<ApiResult<T>> {
  return send<T>(path, {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function getJson<T = unknown>(path: string): Promise<ApiResult<T>> {
  return send<T>(path, { method: "GET" });
}

/** The browser sets the multipart headers itself. */
export function upload<T = unknown>(path: string, form: FormData): Promise<ApiResult<T>> {
  return send<T>(path, { method: "POST", body: form });
}

/** These errors are shown next to a field, so there is no banner text. */
const shownOnField = new Set<ApiError["code"]>(["VALIDATION", "BAD_PASSWORD", "USERNAME_TAKEN"]);

const messageFor: Partial<Record<ApiError["code"], (error: ApiError) => string>> = {
  BAD_CREDENTIALS: (error) => copy.errors.badCredentials(error.attemptsLeft ?? 0),
  BAD_RECOVERY: () => copy.errors.badRecovery,
  RATE_LIMITED: (error) => copy.errors.rateLimited(error.retryAfterMinutes ?? 1),
  GROUP_LIMIT: () => copy.errors.groupLimit,
  CATEGORY_LIMIT: () => copy.errors.categoryLimit,
  SPECIAL_DAY_LIMIT: () => copy.errors.specialDayLimit,
  TODO_LIMIT: (error) =>
    error.date
      ? copy.errors.planDayFull(formatPlainMonthDay(error.date, true))
      : copy.errors.todoLimit,
  PLAN_LIMIT: () => copy.errors.planLimit,
  PLAN_TODO_LIMIT: () => copy.errors.planTodoLimit,
  PLAN_ARCHIVED: () => copy.errors.planArchived,
  PLAN_NOT_FINISHED: () => copy.errors.planNotFinished,
  CONFLICT: () => copy.errors.conflict,
  GROUP_FULL: () => copy.errors.groupFull,
  HAS_PERSON: () => copy.errors.hasPerson,
  OWN_LINK: () => copy.errors.ownLink,
  INVITE_UNAVAILABLE: () => copy.errors.inviteUnavailable,
  GROUP_ARCHIVED: () => copy.errors.groupArchived,
  NOT_OWNER: () => copy.errors.notOwner,
  FILE_TOO_LARGE: () => copy.photo.tooLarge,
  NOT_A_PHOTO: () => copy.photo.notAPhoto,
  HEIC_REJECTED: () => copy.photo.heic,
  BOT_CHECK_FAILED: () => copy.errors.botCheck,
  NETWORK: () => copy.errors.network,
};

export function errorMessage(error: ApiError): string | undefined {
  if (shownOnField.has(error.code)) return undefined;
  return messageFor[error.code]?.(error) ?? copy.errors.generic;
}

export function fieldMessage(error: ApiError | null, field: string): string | undefined {
  const key = error?.fields?.[field];
  if (!key) return undefined;
  return copy.fieldErrors[key] ?? copy.fieldErrors.invalid;
}
