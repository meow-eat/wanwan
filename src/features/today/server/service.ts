import "server-only";

import type { Db } from "@/db/client";
import { scoped } from "@/db/scope";
import type { PlainDate } from "@/domain/plain-date";
import { plainDateIn } from "@/domain/zoned-time";
import { occurrencesFor, type Viewer } from "@/features/events/server/service";
import { specialDaysInRange } from "@/features/special-days/server/service";
import { carryOver, todosOfDay } from "@/features/todos/server/service";

/**
 * Everything the Today page shows, in one transaction: the events of the day (by time), the special
 * days that fall on it and the to-dos under them. Queries are counted in `today.test.ts`; Today has
 * a small budget (SPEC, Efficiency). `asked` is another day picked in the week strip.
 */
export async function getToday(db: Db, viewer: Viewer, now: Date, asked?: PlainDate) {
  const today = plainDateIn(now, viewer.timezone);
  const date = asked ?? today;
  return scoped(
    db,
    viewer.id,
    async (tx, visible) => {
      // One after the other: a transaction has one connection, which runs one query at a time.
      // Unfinished to-dos are carried over whichever day is shown.
      // Today's own list is carried over by `todosOfDay`; another day needs it done first.
      if (date !== today) await carryOver(tx, viewer, now);
      const todos = await todosOfDay(tx, viewer, date, now);
      const events = await occurrencesFor(tx, visible, viewer, { from: date, to: date });
      const specialDays = await specialDaysInRange(tx, visible, viewer.id, {
        from: date,
        to: date,
      });
      return { today, date, events, specialDays, todos };
    },
    now,
  );
}
