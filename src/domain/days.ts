const DAY_MS = 24 * 60 * 60 * 1000;

/** Fixed 24-hour days: links and sessions expire after a duration, not at a calendar boundary. */
export function addDays(from: Date, days: number): Date {
  return new Date(from.getTime() + days * DAY_MS);
}

/** Whole days until `until`, rounded up: a deadline later today still reads "1 day left". */
export function daysLeft(until: Date, now: Date): number {
  return Math.max(0, Math.ceil((until.getTime() - now.getTime()) / DAY_MS));
}
