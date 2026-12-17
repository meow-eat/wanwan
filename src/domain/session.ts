const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

export function sessionExpiry(now: Date, ttlDays: number): Date {
  return new Date(now.getTime() + ttlDays * DAY_MS);
}

export function isExpired(expiresAt: Date, now: Date): boolean {
  return expiresAt.getTime() <= now.getTime();
}

/** Rolling sessions are extended at most once per interval, to avoid a write on every request. */
export function needsTouch(lastUsedAt: Date, now: Date, touchAfterHours: number): boolean {
  return now.getTime() - lastUsedAt.getTime() >= touchAfterHours * HOUR_MS;
}
