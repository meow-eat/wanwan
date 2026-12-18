import { addDays, HOUR_MS } from "./days";

const EPOCH = new Date(0);

/** Seconds for the cookie's Max-Age, from the same day length as `sessionExpiry`. */
export function sessionMaxAgeSeconds(ttlDays: number): number {
  return (addDays(EPOCH, ttlDays).getTime() - EPOCH.getTime()) / 1000;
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
