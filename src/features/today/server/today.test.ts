import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { getDb } from "@/db/client";
import { todos } from "@/db/schema";
import { createEventSchema } from "@/features/events/schema";
import { createEvent } from "@/features/events/server/service";
import { createSpecialDay } from "@/features/special-days/server/service";
import { countQueries } from "@/test/count-queries";
import { clearCrew, makeDuo, makeUser, MARCH_1 } from "@/test/groups";
import { viewerOf } from "@/test/helpers";
import { owner } from "@/test/owner-db";

import { getToday } from "./service";

const NOW = MARCH_1;
const TODAY = "2027-03-01";
/**
 * Without begin and commit: the scope setting, to-dos (carried over and read in one statement),
 * events and the special days. The page adds the session lookup (decisions/016).
 */
const QUERIES_OF_TODAY = 4;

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

  it("shows the carried to-dos to both of two openings at once", async () => {
    await owner.db
      .insert(todos)
      .values({ userId: pim.id, title: "late", date: "2027-02-27", carriedDays: 1 });
    const both = await Promise.all([getToday(getDb(), pim, NOW), getToday(getDb(), pim, NOW)]);
    for (const opened of both) {
      expect(opened.todos).toMatchObject([{ title: "late", date: TODAY, carriedDays: 3 }]);
    }
  });

  it("does not show an unfinished to-do on the past day it is being moved from", async () => {
    await owner.db.insert(todos).values([
      { userId: pim.id, title: "late", date: "2027-02-27" },
      { userId: pim.id, title: "was done", date: "2027-02-27", doneAt: NOW },
    ]);
    const past = await getToday(getDb(), pim, NOW, "2027-02-27");
    expect(past.todos.map((t) => t.title)).toEqual(["was done"]);
  });

  it("runs no more queries for another day than for today", async () => {
    const work = await countQueries((counted) => getToday(counted, pim, NOW, "2027-03-03"));
    expect(work).toBeLessThanOrEqual(QUERIES_OF_TODAY);
  });

  it("shows another day of the week, still carrying old to-dos to today", async () => {
    const db = getDb();
    await createEvent(db, pim, event("Later", { startDate: "2027-03-03" }), NOW);
    await owner.db.insert(todos).values([
      { userId: pim.id, title: "late", date: "2027-02-27", sort: 0 },
      { userId: pim.id, title: "then", date: "2027-03-03", sort: 0 },
    ]);
    const other = await getToday(db, pim, NOW, "2027-03-03");
    expect(other).toMatchObject({ today: TODAY, date: "2027-03-03" });
    expect(other.events.map((e) => e.title)).toEqual(["Later"]);
    expect(other.todos.map((t) => t.title)).toEqual(["then"]);
    expect((await getToday(db, pim, NOW)).todos.map((t) => t.title)).toEqual(["late"]);
  });

  it(`runs ${QUERIES_OF_TODAY} queries at most, not counting begin and commit`, async () => {
    await createEvent(getDb(), pim, event("Dentist"), NOW);
    await owner.db.insert(todos).values({ userId: pim.id, title: "late", date: "2027-02-27" });
    const work = await countQueries((counted) => getToday(counted, pim, NOW));
    expect(work).toBeLessThanOrEqual(QUERIES_OF_TODAY);
  });
});
