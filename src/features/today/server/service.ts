import "server-only";

import type { Db } from "@/db/client";
import { scoped } from "@/db/scope";
import { plainDateIn } from "@/domain/zoned-time";
import { occurrencesFor, type Viewer } from "@/features/events/server/service";
import { specialDaysInRange } from "@/features/special-days/server/service";
import { loadToday } from "@/features/todos/server/service";

/**
 * Everything the Today page shows, in one transaction: the events of the day (by time), the special
 * days that fall on it and the to-dos under them. Queries are counted in `today.test.ts`; Today has
 * a small budget (SPEC, Efficiency).
 */
export async function getToday(db: Db, viewer: Viewer, now: Date) {
  const date = plainDateIn(now, viewer.timezone);
  return scoped(
    db,
    viewer.id,
    async (tx, visible) => {
      // One after the other: a transaction has one connection, which runs one query at a time.
      const todos = await loadToday(tx, viewer, now);
      const events = await occurrencesFor(tx, visible, viewer, { from: date, to: date });
      const specialDays = await specialDaysInRange(tx, visible, viewer.id, {
        from: date,
        to: date,
      });
      return { date, events, specialDays, todos };
    },
    now,
  );
}
