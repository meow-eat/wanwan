import type { PlainDate } from "@/domain/plain-date";
import { plainDateIn } from "@/domain/zoned-time";
import { formatClock } from "@/features/events/format";
import { formatPlainMonthDay } from "@/lib/format-plain-date";

/** The clock for a comment of today, else its day; the year only when it is not this one. */
export function formatCommentTime(createdAt: string, timeZone: string, today: PlainDate) {
  const day = plainDateIn(new Date(createdAt), timeZone);
  if (day === today) return formatClock(new Date(createdAt), timeZone);
  return formatPlainMonthDay(day, day.slice(0, 4) !== today.slice(0, 4));
}
