import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { getDb } from "@/db/client";
import { events } from "@/db/schema";
import { deleteGroup, leaveGroup, restoreGroup } from "@/features/groups/server/service";
import { clearCrew, MARCH_1, seedCrew } from "@/test/groups";
import { viewerOf } from "@/test/helpers";
import { owner } from "@/test/owner-db";

import { createEventSchema } from "../schema";
import { createEvent, deleteEvent, getEvent } from "./service";

const db = getDb();
const NOW = MARCH_1;

let pim: ReturnType<typeof viewerOf>;
let nook: ReturnType<typeof viewerOf>;
let mew: ReturnType<typeof viewerOf>;
let crew: string;

beforeEach(async () => {
  const seeded = await seedCrew();
  [pim, nook, mew] = [viewerOf(seeded.pim), viewerOf(seeded.nook), viewerOf(seeded.mew)];
  crew = seeded.crew;
});

afterAll(clearCrew);

const add = async (who: typeof pim, extra: object = {}) =>
  (
    await createEvent(
      db,
      who,
      createEventSchema.parse({
        title: "Hotpot",
        groupId: crew,
        startDate: "2027-03-05",
        ...extra,
      }),
      NOW,
    )
  ).id;
const rowOf = async (id: string) =>
  (await owner.db.select().from(events).where(eq(events.id, id)))[0]!;

describe("the group events of a member who leaves", () => {
  it("go to the group owner, still under the creator's name", async () => {
    const id = await add(nook);
    await leaveGroup(db, nook.id, crew, NOW);

    await expect(getEvent(db, pim, id, NOW)).resolves.toMatchObject({
      canEdit: true,
      creatorName: "nook",
      byMe: false,
    });
    await expect(getEvent(db, mew, id, NOW)).resolves.toMatchObject({ canEdit: false });
    await expect(getEvent(db, nook, id, NOW)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(deleteEvent(db, nook.id, id, NOW)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(deleteEvent(db, pim.id, id, NOW)).resolves.not.toThrow();
  });

  it("go to the next owner when the owner leaves", async () => {
    const id = await add(pim);
    await leaveGroup(db, pim.id, crew, NOW);

    expect(await rowOf(id)).toMatchObject({ ownerId: nook.id, createdBy: pim.id });
    await expect(getEvent(db, pim, id, NOW)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("leave with them as personal events when Hidden", async () => {
    const id = await add(nook, { hidden: true });
    await leaveGroup(db, nook.id, crew, NOW);

    expect(await rowOf(id)).toMatchObject({
      ownerId: nook.id,
      groupId: null,
      categoryId: null,
      hidden: true,
    });
    await expect(getEvent(db, nook, id, NOW)).resolves.toMatchObject({ group: null });
    await expect(getEvent(db, pim, id, NOW)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("stay where they are when the whole group is deleted and restored", async () => {
    const id = await add(nook);
    await deleteGroup(db, pim.id, crew, NOW);
    expect(await rowOf(id)).toMatchObject({ ownerId: nook.id });
    await restoreGroup(db, pim.id, crew, NOW);
    expect(await rowOf(id)).toMatchObject({ ownerId: nook.id });
  });

  it("stay with the last member, who keeps the archive", async () => {
    await leaveGroup(db, nook.id, crew, NOW);
    await leaveGroup(db, mew.id, crew, NOW);
    const id = await add(pim);
    await leaveGroup(db, pim.id, crew, NOW);
    expect(await rowOf(id)).toMatchObject({ ownerId: pim.id, groupId: crew });
  });
});
