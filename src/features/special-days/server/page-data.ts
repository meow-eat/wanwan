import "server-only";

import { getDb } from "@/db/client";
import { systemClock } from "@/domain/clock";
import { nextSpecialDayDate } from "@/domain/special-day";
import { plainDateIn } from "@/domain/zoned-time";

import { getSpecialDay, listSpecialDays } from "./service";

const todayFor = (timezone: string) => plainDateIn(systemClock.now(), timezone);

/** The list as plain data for a page. Soonest first, so what is coming up is at the top. */
export async function loadSpecialDayList(user: { id: string; timezone: string }) {
  const { days } = await listSpecialDays(getDb(), user.id, systemClock.now());
  const today = todayFor(user.timezone);
  const next = (day: { date: string; repeat: "yearly" | "monthly" | "once" }) =>
    nextSpecialDayDate(day, today);
  return days
    .map(({ id, kind, name, date, repeat }) => ({
      ...{ id, kind, name, date, repeat },
      next: next({ date, repeat }),
    }))
    .sort(
      (a, b) => (a.next ?? "9999").localeCompare(b.next ?? "9999") || a.name.localeCompare(b.name),
    );
}

/** What the form needs: today (for the calendar) and whether an anniversary can be added. */
export async function loadSpecialDayForm(user: { id: string; timezone: string }) {
  const { hasPerson } = await listSpecialDays(getDb(), user.id, systemClock.now());
  return { hasPerson, today: todayFor(user.timezone) };
}

/** One special day for its edit page; `updatedAt` goes to the browser as text. */
export async function loadSpecialDay(user: { id: string; timezone: string }, id: string) {
  const day = await getSpecialDay(getDb(), user.id, id, systemClock.now());
  return {
    day: { ...day, updatedAt: day.updatedAt.toISOString() },
    today: todayFor(user.timezone),
  };
}
