const DAY_MS = 24 * 60 * 60 * 1000;

/** Fixed 24-hour days: links and sessions expire after a duration, not at a calendar boundary. */
export function addDays(from: Date, days: number): Date {
  return new Date(from.getTime() + days * DAY_MS);
}
