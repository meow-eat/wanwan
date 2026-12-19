import { addDays, DAY_MS, HOUR_MS } from "./days";

/** Seconds for the cookie's Max-Age. Days are fixed 24-hour days here, as in `addDays`. */
export function sessionMaxAgeSeconds(ttlDays: number): number {
  return (ttlDays * DAY_MS) / 1000;
}

export function sessionExpiry(now: Date, ttlDays: number): Date {
  return addDays(now, ttlDays);
}

export function isExpired(expiresAt: Date, now: Date): boolean {
  return expiresAt.getTime() <= now.getTime();
}

/** Rolling sessions are extended at most once per interval, to avoid a write on every request. */
export function needsTouch(lastUsedAt: Date, now: Date, touchAfterHours: number): boolean {
  return now.getTime() - lastUsedAt.getTime() >= touchAfterHours * HOUR_MS;
}
