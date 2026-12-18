const MS_PER_DAY = 86_400_000;

/** When a group archived at `archivedAt` is removed for good. UTC has no daylight saving. */
export function archiveDeadline(archivedAt: Date, days: number): Date {
  return new Date(archivedAt.getTime() + days * MS_PER_DAY);
}
