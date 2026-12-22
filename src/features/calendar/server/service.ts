import "server-only";

import { config } from "@/config";
import type { Db } from "@/db/client";
import { scoped } from "@/db/scope";
import { type CalendarView, viewRange } from "@/domain/calendar";
import { type GroupColor, groupColors } from "@/domain/enums";
import type { PlainDate } from "@/domain/plain-date";
import { plainDateIn } from "@/domain/zoned-time";
import { occurrencesFor, type Viewer } from "@/features/events/server/service";
import { selectGroups } from "@/features/groups/server/repository";
import { specialDaysInRange } from "@/features/special-days/server/service";
import { carryAndLoadDay, todoCountsBetween } from "@/features/todos/server/service";

/**
 * Everything one calendar view shows, in one transaction and a fixed number of queries whatever
 * the number of events. Day lists its to-dos, Week only counts them and Month draws none.
 */
export async function getCalendar(
  db: Db,
  viewer: Viewer,
  { view, date }: { view: CalendarView; date: PlainDate },
  now: Date,
) {
  const range = viewRange(view, date);
  return scoped(
    db,
    viewer.id,
    async (tx, visible) => {
      // One after the other: a transaction has one connection, which runs one query at a time.
      const todos = view === "day" ? await carryAndLoadDay(tx, viewer, date, now) : [];
      const todoCounts = view === "week" ? await todoCountsBetween(tx, viewer, range, now) : [];
      const events = await occurrencesFor(tx, visible, viewer, range);
      const specialDays = await specialDaysInRange(tx, visible, viewer.id, range);
      // The chips list every group, so they stay put while moving between weeks.
      const rows = await selectGroups(tx, visible, viewer.id, {
        limit: config.group.maxPerUser + 1,
      });
      const groups = rows.map(({ id, name, kind, color }) => ({
        id,
        name,
        kind,
        color: groupColors.find((known) => known === color) ?? (groupColors[0] as GroupColor),
      }));
      const today = plainDateIn(now, viewer.timezone);
      return { view, date, range, today, events, specialDays, todos, todoCounts, groups };
    },
    now,
  );
}

export type Calendar = Awaited<ReturnType<typeof getCalendar>>;
