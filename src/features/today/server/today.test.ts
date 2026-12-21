import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { getDb } from "@/db/client";
import { todos } from "@/db/schema";
import { createEventSchema } from "@/features/events/schema";
import { createEvent } from "@/features/events/server/service";
import { createSpecialDay } from "@/features/special-days/server/service";
import { testAppDatabaseUrl } from "@/test/env";
import { clearCrew, makeDuo, makeUser, MARCH_1 } from "@/test/groups";
import { viewerOf } from "@/test/helpers";
import { owner } from "@/test/owner-db";

import { getToday } from "./service";

const NOW = MARCH_1;
const TODAY = "2027-03-01";
/**
 * Without begin and commit: the scope setting, carry-over, to-dos, two for events (single and
 * repeating, see `selectEventsInWindow`) and the special days. The page adds the session lookup,
 * so 7 in all against the target of about 5 (open question in PROGRESS).
 */
const QUERIES_OF_TODAY = 6;

let pim: ReturnType<typeof viewerOf>;
let mew: ReturnType<typeof viewerOf>;
let nook: ReturnType<typeof viewerOf>;

beforeEach(async () => {
  await clearCrew();
  [pim, mew, nook] = [
    viewerOf(await makeUser("pim")),
    viewerOf(await makeUser("mew")),
    viewerOf(await makeUser("nook")),
  ];
  await makeDuo([pim.id, mew.id]);
});

afterAll(clearCrew);

const event = (title: string, extra: object = {}) =>
  createEventSchema.parse({ title, startDate: TODAY, ...extra });

describe("the Today page", () => {
  it("has the events of the day and the to-dos, in order", async () => {
    const db = getDb();
    await createEvent(
      db,
      pim,
      event("Dentist", { allDay: false, startTime: "10:00", endTime: "11:00" }),
      NOW,
    );
    await createEvent(
      db,
      pim,
      event("Lunch", { allDay: false, startTime: "13:00", endTime: "14:00" }),
      NOW,
    );
    await createEvent(db, pim, event("Other day", { startDate: "2027-03-02" }), NOW);
    await owner.db.insert(todos).values([
      { userId: pim.id, title: "second", date: TODAY, sort: 1 },
      { userId: pim.id, title: "first", date: TODAY, sort: 0 },
      { userId: pim.id, title: "late", date: "2027-02-27", sort: 5 },
    ]);
    const today = await getToday(db, pim, NOW);
    expect(today.date).toBe(TODAY);
    expect(today.events.map((e) => e.title)).toEqual(["Dentist", "Lunch"]);
    expect(today.todos.map((t) => t.title)).toEqual(["first", "second", "late"]);
    expect(today.todos.at(-1)).toMatchObject({ carriedDays: 2 });
  });

  it("has the special days that fall on today, and not those of another day", async () => {
    const db = getDb();
    const add = (userId: string, input: Parameters<typeof createSpecialDay>[2]) =>
      createSpecialDay(db, userId, input, NOW);
    await add(pim.id, { kind: "birthday", name: "Nook", date: "1995-03-01", repeat: "yearly" });
    await add(pim.id, {
      kind: "birthday",
      name: "Not today",
      date: "1995-03-02",
      repeat: "yearly",
    });
    await add(pim.id, { kind: "anniversary", name: "Us", date: "2024-03-01", repeat: "yearly" });
    const names = async (who: typeof pim) =>
      (await getToday(db, who, NOW)).specialDays.map((day) => day.name);
    expect(await names(pim)).toEqual(["Nook", "Us"]);
    // The anniversary is the duo's; the birthday is Pim's alone.
    expect(await names(mew)).toEqual(["Us"]);
    expect(await names(nook)).toEqual([]);
  });

  it("shows nothing of another person's to-dos or private events", async () => {
    const db = getDb();
    await createEvent(db, pim, event("Pim only", { hidden: true }), NOW);
    await owner.db.insert(todos).values({ userId: pim.id, title: "Private", date: TODAY });
    for (const other of [mew, nook]) {
      const today = await getToday(db, other, NOW);
      expect(today.todos).toEqual([]);
      expect(today.events).toEqual([]);
    }
  });

  it(`runs ${QUERIES_OF_TODAY} queries at most, not counting begin and commit`, async () => {
    const queries: string[] = [];
    const pool = new Pool({ connectionString: testAppDatabaseUrl });
    const counted = drizzle(pool, { logger: { logQuery: (query) => queries.push(query) } });
    try {
      await createEvent(getDb(), pim, event("Dentist"), NOW);
      await owner.db.insert(todos).values({ userId: pim.id, title: "late", date: "2027-02-27" });
      await getToday(counted, pim, NOW);
      const work = queries.filter((query) => query !== "begin" && query !== "commit");
      expect(work.length).toBeLessThanOrEqual(QUERIES_OF_TODAY);
    } finally {
      await pool.end();
    }
  });
});
