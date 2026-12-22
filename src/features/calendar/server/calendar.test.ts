import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { getDb } from "@/db/client";
import { todos } from "@/db/schema";
import { createEventSchema } from "@/features/events/schema";
import { createEvent } from "@/features/events/server/service";
import { countQueries } from "@/test/count-queries";
import { clearCrew, makeDuo, makeUser, MARCH_1, seedCrew } from "@/test/groups";
import { viewerOf } from "@/test/helpers";
import { owner } from "@/test/owner-db";

import { getCalendar } from "./service";

const db = getDb();
const NOW = MARCH_1;

let pim: ReturnType<typeof viewerOf>;
let nook: ReturnType<typeof viewerOf>;
let outsider: ReturnType<typeof viewerOf>;
let crew: string;

beforeEach(async () => {
  const seeded = await seedCrew();
  pim = viewerOf(seeded.pim);
  nook = viewerOf(seeded.nook);
  outsider = viewerOf(await makeUser("outsider"));
  crew = seeded.crew;
});

afterAll(clearCrew);

const add = (who: typeof pim, title: string, extra: object = {}) =>
  createEvent(db, who, createEventSchema.parse({ title, startDate: "2027-03-05", ...extra }), NOW);
const week = (who: typeof pim) => getCalendar(db, who, { view: "week", date: "2027-03-05" }, NOW);
const titles = async (who: typeof pim) => (await week(who)).events.map((e) => e.title);

describe("what a calendar shows", () => {
  it("never has another person's personal or hidden events", async () => {
    await add(pim, "Dentist");
    await add(pim, "Surprise", { groupId: crew, hidden: true });
    await add(pim, "Hotpot", { groupId: crew });
    expect(await titles(nook)).toEqual(["Hotpot"]);
    expect(await titles(outsider)).toEqual([]);
    expect((await week(outsider)).groups).toEqual([]);
  });

  it("shows a duo each other's own events, marked as not theirs, but never hidden ones", async () => {
    await makeDuo([pim.id, outsider.id]);
    await add(pim, "Dentist");
    await add(pim, "Surprise", { hidden: true });
    const { events } = await week(outsider);
    expect(events).toMatchObject([{ title: "Dentist", isMine: false, groupId: null }]);
    expect(await titles(nook)).toEqual([]);
  });

  it("gives a group event the group and the viewer's colour for it", async () => {
    await add(pim, "Hotpot", { groupId: crew });
    const { events, groups } = await week(nook);
    expect(groups).toMatchObject([{ id: crew, name: "Weekend crew", kind: "friends" }]);
    expect(events[0]).toMatchObject({ groupKind: "friends", groupColor: groups[0]!.color });
  });

  it("expands a weekly repeat without storing copies", async () => {
    await add(pim, "Gym", { repeat: { frequency: "weekly", end: { kind: "never" } } });
    const month = await getCalendar(db, pim, { view: "month", date: "2027-03-05" }, NOW);
    expect(month.events.map((e) => e.startDate)).toEqual([
      "2027-03-05",
      "2027-03-12",
      "2027-03-19",
      "2027-03-26",
      "2027-04-02",
    ]);
  });

  it("follows the viewer's time zone", async () => {
    await add(pim, "Late call", { allDay: false, startTime: "02:00", endTime: "03:00" });
    const away = viewerOf(pim.id, { timezone: "Europe/London" });
    const on = async (who: typeof pim, date: string) =>
      (await getCalendar(db, who, { view: "day", date }, NOW)).events.length;
    expect(await on(pim, "2027-03-05")).toBe(1);
    expect(await on(away, "2027-03-04")).toBe(1);
    expect(await on(away, "2027-03-05")).toBe(0);
  });

  it("counts only the viewer's own to-dos, after carrying old ones to today", async () => {
    await owner.db.insert(todos).values([
      { userId: pim.id, title: "late", date: "2027-02-27", sort: 0 },
      { userId: pim.id, title: "done", date: "2027-03-01", sort: 1, doneAt: NOW },
      { userId: nook.id, title: "not mine", date: "2027-03-01", sort: 0 },
    ]);
    const { todoCounts } = await getCalendar(db, pim, { view: "week", date: "2027-03-01" }, NOW);
    expect(todoCounts).toEqual([{ date: "2027-03-01", total: 2, done: 1 }]);
  });
});

describe("the Day view of a past day", () => {
  it("does not list an unfinished to-do that moves to today", async () => {
    await owner.db.insert(todos).values([
      { userId: pim.id, title: "late", date: "2027-02-27" },
      { userId: pim.id, title: "was done", date: "2027-02-27", doneAt: NOW },
    ]);
    const past = await getCalendar(db, pim, { view: "day", date: "2027-02-27" }, NOW);
    expect(past.todos.map((t) => t.title)).toEqual(["was done"]);
  });
});

describe("queries", () => {
  it("are as many for many events as for none", async () => {
    const run = () =>
      countQueries((counted) =>
        getCalendar(counted, pim, { view: "week", date: "2027-03-05" }, NOW),
      );
    const empty = await run();
    for (const title of ["a", "b", "c"]) await add(pim, title, { groupId: crew });
    expect(await run()).toBe(empty);
  });
});
