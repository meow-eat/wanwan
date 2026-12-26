import { eq, sql } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { getDb } from "@/db/client";
import { eventRsvps, events, users } from "@/db/schema";
import { scoped } from "@/db/scope";
import { createEventSchema, updateEventSchema } from "@/features/events/schema";
import { createEvent, getEvent, updateEvent } from "@/features/events/server/service";
import { deleteGroup, leaveGroup } from "@/features/groups/server/service";
import { clearCrew, makeDuo, makeGroup, makeUser, MARCH_1, seedCrew } from "@/test/groups";
import { codeOf, viewerOf } from "@/test/helpers";
import { owner } from "@/test/owner-db";

import { getRsvps, setRsvp } from "./service";

const db = getDb();
const NOW = MARCH_1;

let pim: string;
let nook: string;
let mew: string;
let crew: string;

beforeEach(async () => {
  ({ pim, nook, mew, crew } = await seedCrew());
});

afterAll(clearCrew);

const add = async (extra: object = {}) =>
  (
    await createEvent(
      db,
      viewerOf(pim),
      createEventSchema.parse({
        title: "Hotpot",
        groupId: crew,
        startDate: "2027-03-05",
        ...extra,
      }),
      NOW,
    )
  ).id;
const answers = async (who: string, id: string) =>
  (await getRsvps(db, who, id, NOW))!.members.map((m) => [m.nickname, m.answer]);

describe("answering a group event", () => {
  it("lists every member with their answer, and lets it change", async () => {
    const id = await add();
    await setRsvp(db, nook, id, { status: "going" }, NOW);
    const view = await setRsvp(db, nook, id, { status: "maybe" }, NOW);

    expect(view.mine).toBe("maybe");
    expect(await answers(pim, id)).toEqual([
      ["pim", null],
      ["nook", "maybe"],
      ["mew", null],
    ]);
  });

  it("keeps one answer for a whole repeating series", async () => {
    const id = await add({
      repeat: { frequency: "weekly", end: { kind: "count", count: 3 } },
    });
    await setRsvp(db, nook, id, { status: "going" }, NOW);
    await setRsvp(db, nook, id, { status: "not_going" }, NOW);
    expect(await owner.db.select().from(eventRsvps)).toHaveLength(1);
  });

  it("is a 404 for outsiders and for members who left, who are no longer counted", async () => {
    const id = await add();
    await setRsvp(db, nook, id, { status: "going" }, NOW);
    await leaveGroup(db, nook, crew, NOW);
    const outsider = await makeUser("outsider");

    for (const who of [nook, outsider]) {
      expect(await codeOf(() => getRsvps(db, who, id, NOW))).toBe("NOT_FOUND");
      expect(await codeOf(() => setRsvp(db, who, id, { status: "going" }, NOW))).toBe("NOT_FOUND");
    }
    expect(await answers(mew, id)).toEqual([
      ["pim", null],
      ["mew", null],
    ]);
  });

  it("is read-only once the group is deleted", async () => {
    const id = await add();
    await setRsvp(db, nook, id, { status: "going" }, NOW);
    await deleteGroup(db, pim, crew, NOW);

    expect(await getRsvps(db, nook, id, NOW)).toMatchObject({ closed: true, mine: "going" });
    expect(await codeOf(() => setRsvp(db, nook, id, { status: "maybe" }, NOW))).toBe(
      "GROUP_ARCHIVED",
    );
  });

  it("does not exist on personal, duo or Hidden events", async () => {
    const us = await makeDuo([pim, nook]);
    for (const extra of [{ groupId: null }, { groupId: us }, { hidden: true }]) {
      const id = await add(extra);
      expect(await getRsvps(db, pim, id, NOW)).toBeNull();
      expect(await codeOf(() => setRsvp(db, pim, id, { status: "going" }, NOW))).toBe("NOT_FOUND");
    }
  });
});

describe("answers when things change", () => {
  it("are cleared when the event moves to another group", async () => {
    const other = await makeGroup("Other", [pim, nook]);
    const id = await add();
    await setRsvp(db, nook, id, { status: "going" }, NOW);
    const { updatedAt } = await getEvent(db, viewerOf(pim), id, NOW);
    const input = { title: "Hotpot", groupId: other, startDate: "2027-03-05", updatedAt };
    await updateEvent(db, viewerOf(pim), id, updateEventSchema.parse(input), NOW);

    expect(await answers(nook, id)).toEqual([
      ["pim", null],
      ["nook", null],
    ]);
  });

  it("refuses one given while the event is being moved", async () => {
    const other = await makeGroup("Other", [pim, nook]);
    const id = await add();
    let answering: Promise<unknown> = Promise.resolve();
    await owner.db.transaction(async (tx) => {
      await tx.update(events).set({ groupId: other }).where(eq(events.id, id));
      answering = codeOf(() => setRsvp(db, nook, id, { status: "going" }, NOW));
      await tx.execute(sql`select pg_sleep(0.5)`);
    });

    expect(await answering).toBe("CONFLICT");
    expect(await owner.db.select().from(eventRsvps)).toEqual([]);
  });

  it("is a 404 when the event is being hidden", async () => {
    const id = await add();
    let answering: Promise<unknown> = Promise.resolve();
    await owner.db.transaction(async (tx) => {
      await tx.update(events).set({ hidden: true }).where(eq(events.id, id));
      answering = codeOf(() => setRsvp(db, nook, id, { status: "going" }, NOW));
      await tx.execute(sql`select pg_sleep(0.5)`);
    });

    expect(await answering).toBe("NOT_FOUND");
    expect(await owner.db.select().from(eventRsvps)).toEqual([]);
  });

  it("names no photo the viewer of a deleted group could not load", async () => {
    await owner.db.update(users).set({ avatarPath: "avatars/a.webp" });
    const id = await add();
    const photos = async () =>
      (await getRsvps(db, nook, id, NOW))!.members.map((m) => m.avatarVersion !== null);
    expect(await photos()).toEqual([true, true, true]);

    await deleteGroup(db, pim, crew, NOW);
    expect(await photos()).toEqual([false, true, false]);
  });
});

describe("the database policies on answers", () => {
  const insert = (as: string, eventId: string, userId: string) =>
    scoped(db, as, (tx) => tx.insert(eventRsvps).values({ eventId, userId, status: "going" }), NOW);
  const readAll = (as: string) => scoped(db, as, (tx) => tx.select().from(eventRsvps), NOW);

  it("lets nobody answer for someone else, or from outside the group", async () => {
    const id = await add();
    const outsider = await makeUser("outsider");
    await expect(insert(nook, id, mew)).rejects.toThrow();
    await expect(insert(outsider, id, outsider)).rejects.toThrow();
  });

  it("shows answers only to people who can see the event", async () => {
    const id = await add();
    await setRsvp(db, nook, id, { status: "going" }, NOW);
    expect(await readAll(mew)).toHaveLength(1);
    expect(await readAll(await makeUser("outsider"))).toEqual([]);
    await scoped(db, mew, (tx) => tx.update(eventRsvps).set({ status: "maybe" }), NOW);
    const [row] = await owner.db.select().from(eventRsvps).where(eq(eventRsvps.userId, nook));
    expect(row!.status).toBe("going");
  });
});
