import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { getDb } from "@/db/client";
import { deleteGroup } from "@/features/groups/server/service";
import { clearCrew, makeUser, MARCH_1, seedCrew } from "@/test/groups";
import { viewerOf } from "@/test/helpers";

import { createEventSchema } from "../schema";
import { createEvent, listComingGroupEvents } from "./service";

const db = getDb();
const NOW = MARCH_1;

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
  createEvent(
    db,
    pim,
    createEventSchema.parse({ title, groupId: crew, startDate: "2027-03-05", ...extra }),
    NOW,
  );
const coming = async (who: typeof pim) =>
  (await listComingGroupEvents(db, who, crew, NOW)).map((event) => event.title);

describe("the coming events of a group", () => {
  it("lists today's and later ones soonest first, with who made them", async () => {
    await add("Later", { startDate: "2027-03-20" });
    await add("Today", { startDate: "2027-03-01" });
    await add("Past", { startDate: "2027-02-27" });
    await add("Too far", { startDate: "2027-04-12" });
    await createEvent(
      db,
      pim,
      createEventSchema.parse({ title: "Own", startDate: "2027-03-05" }),
      NOW,
    );
    const events = await listComingGroupEvents(db, nook, crew, NOW);
    expect(events.map((event) => event.title)).toEqual(["Today", "Later"]);
    expect(events[0]).toMatchObject({ creatorName: "pim", byMe: false });
  });

  it("lists each coming date of a weekly event", async () => {
    await add("Run", { repeat: { frequency: "weekly", end: { kind: "count", count: 3 } } });
    expect(await coming(nook)).toEqual(["Run", "Run", "Run"]);
  });

  it("keeps a Hidden event to its creator, and shows an outsider nothing", async () => {
    await add("Surprise", { hidden: true });
    await add("Hotpot");
    expect(await coming(pim)).toEqual(["Hotpot", "Surprise"]);
    expect(await coming(nook)).toEqual(["Hotpot"]);
    expect(await coming(viewerOf(await makeUser("outsider")))).toEqual([]);
  });

  it("still lists the events of a deleted group, for its archive", async () => {
    await add("Hotpot");
    await deleteGroup(db, pim.id, crew, NOW);
    expect(await coming(nook)).toEqual(["Hotpot"]);
  });
});
