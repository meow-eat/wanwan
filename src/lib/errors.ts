import type { copy } from "@/copy";

export const errorStatus = {
  VALIDATION: 400,
  BOT_CHECK_FAILED: 400,
  UNAUTHENTICATED: 401,
  BAD_CREDENTIALS: 401,
  BAD_RECOVERY: 401,
  BAD_PASSWORD: 403,
  BAD_ORIGIN: 403,
  NOT_OWNER: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INVITE_UNAVAILABLE: 404,
  FILE_TOO_LARGE: 413,
  NOT_A_PHOTO: 415,
  HEIC_REJECTED: 415,
  USERNAME_TAKEN: 409,
  GROUP_LIMIT: 409,
  GROUP_FULL: 409,
  CATEGORY_LIMIT: 409,
  SPECIAL_DAY_LIMIT: 409,
  TODO_LIMIT: 409,
  PLAN_LIMIT: 409,
  PLAN_TODO_LIMIT: 409,
  PLAN_ARCHIVED: 409,
  PLAN_NOT_FINISHED: 409,
  GROUP_ARCHIVED: 409,
  HAS_PERSON: 409,
  OWN_LINK: 409,
  RATE_LIMITED: 429,
  INTERNAL: 500,
} as const;

export type ErrorCode = keyof typeof errorStatus;

export type FieldErrorKey = keyof typeof copy.fieldErrors;

export type ErrorDetails = {
  fields?: Record<string, FieldErrorKey>;
  attemptsLeft?: number;
  retryAfterMinutes?: number;
  suggestions?: string[];
  /** The day that is too full, for `TODO_LIMIT` from a plan. */
  date?: string;
};

export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    readonly details: ErrorDetails = {},
  ) {
    super(code);
    this.name = "AppError";
  }

  get status(): number {
    return errorStatus[this.code];
  }
}
