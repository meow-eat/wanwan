import "server-only";
import { retryAfterMinutes } from "@/domain/rate-limit";
import { AppError } from "@/lib/errors";
import type { AuthDeps } from "./deps";
import { countAttempt, restartWindow } from "./repository";

export type Rule = { limit: number; windowSeconds: number };

export function rateLimited(windowStart: Date, rule: Rule, now: Date): AppError {
  return new AppError("RATE_LIMITED", {
    retryAfterMinutes: retryAfterMinutes(windowStart, rule.windowSeconds, now),
  });
}

/** Counts an attempt and throws once the rule is exceeded. */
export async function takeAttempt({ db, clock }: AuthDeps, key: string, rule: Rule) {
  const now = clock.now();
  const row = await countAttempt(db, key, rule.windowSeconds, now);
  if (row.count > rule.limit) throw rateLimited(row.windowStart, rule, now);
  return row;
}

/**
 * Call when an attempt really failed. The failure that reaches the limit starts the pause; a
 * success never moves the window. Returns the start of the window now in force.
 */
export async function recordFailure(
  { db, clock }: AuthDeps,
  key: string,
  attempt: { count: number; windowStart: Date },
  rule: Rule,
): Promise<Date> {
  if (attempt.count < rule.limit) return attempt.windowStart;
  const now = clock.now();
  await restartWindow(db, key, now);
  return now;
}
