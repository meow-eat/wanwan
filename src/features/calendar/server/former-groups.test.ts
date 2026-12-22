import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { getDb } from "@/db/client";
import { createEventSchema } from "@/features/events/schema";
import { createEvent, getEvent, listEvents } from "@/features/events/server/service";
import { deleteGroup, leaveGroup, restoreGroup } from "@/features/groups/server/service";
import { createSpecialDay } from "@/features/special-days/server/service";
import { getToday } from "@/features/today/server/service";
import { clearCrew, makeDuo, MARCH_1, seedCrew } from "@/test/groups";
import { viewerOf } from "@/test/helpers";

import { getCalendar } from "./service";

const db = getDb();
const NOW = MARCH_1;
const DAY = "2027-03-01";

let pim: ReturnType<typeof viewerOf>;
let nook: ReturnType<typeof viewerOf>;
let crew: string;

beforeEach(async () => {
  const seeded = await seedCrew();
  pim = viewerOf(seeded.pim);
  nook = viewerOf(seeded.nook);
  crew = seeded.crew;
});

afterAll(clearCrew);

const add = (title: string, extra: object = {}) =>
  createEvent(db, pim, createEventSchema.parse({ title, startDate: DAY, ...extra }), NOW);

/** The titles on each screen that shows events without being asked for one group. */
async function onScreens(who: typeof pim) {
  const views = ["day", "week", "month"] as const;
  const shown = await Promise.all([
    getToday(db, who, NOW),
    ...views.map((view) => getCalendar(db, who, { view, date: DAY }, NOW)),
  ]);
  return shown.map(({ events }) => events.map((event) => event.title));
}

const everywhere = (...titles: string[]) => [titles, titles, titles, titles];

describe("a group the person is no longer in", () => {
  it("is off Today and the calendar for someone who left", async () => {
    await add("Hotpot", { groupId: crew });
    await leaveGroup(db, nook.id, crew, NOW);
    expect(await onScreens(nook)).toEqual(everywhere());
    expect(await onScreens(pim)).toEqual(everywhere("Hotpot"));
  });

  it("is off both once deleted, can still be read, and comes back when restored", async () => {
    const { id } = await add("Hotpot", { groupId: crew });
    await deleteGroup(db, pim.id, crew, NOW);
    expect(await onScreens(pim)).toEqual(everywhere());
    expect(await onScreens(nook)).toEqual(everywhere());
    await expect(getEvent(db, nook, id, NOW)).resolves.toMatchObject({ title: "Hotpot" });
    const asked = await listEvents(db, nook, { from: DAY, to: DAY, groupId: crew }, NOW);
    expect(asked.map((event) => event.title)).toEqual(["Hotpot"]);
    await restoreGroup(db, pim.id, crew, NOW);
    expect(await onScreens(nook)).toEqual(everywhere("Hotpot"));
  });

  it("takes a removed person's events and anniversary away, and keeps their own things", async () => {
    const duo = await makeDuo([pim.id, nook.id]);
    await add("Pim's dentist");
    await add("Date night", { groupId: duo });
    const us = { kind: "anniversary", name: "Us", date: "2024-03-01", repeat: "yearly" } as const;
    await createSpecialDay(db, pim.id, us, NOW);
    await deleteGroup(db, pim.id, duo, NOW, "UNPAIR");
    expect(await onScreens(nook)).toEqual(everywhere());
    expect(await onScreens(pim)).toEqual(everywhere("Pim's dentist"));
    expect((await getToday(db, nook, NOW)).specialDays).toEqual([]);
  });
});
