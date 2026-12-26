import { plainDateIn } from "@/domain/zoned-time";
import { formatClock } from "@/features/events/format";
import { formatPlainMonthDay } from "@/lib/format-plain-date";

/** The clock for a comment of today, else its day; the year only when it is not this one. */
export function formatCommentTime(createdAt: string, timeZone: string, now: Date) {
  const day = plainDateIn(new Date(createdAt), timeZone);
  const today = plainDateIn(now, timeZone);
  if (day === today) return formatClock(new Date(createdAt), timeZone);
  return formatPlainMonthDay(day, day.slice(0, 4) !== today.slice(0, 4));
}
