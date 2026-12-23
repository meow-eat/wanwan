import { readFileSync } from "node:fs";

import { and, eq, sql } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { config } from "@/config";
import { getDb } from "@/db/client";
import { events, groupMembers } from "@/db/schema";
import { scoped } from "@/db/scope";
import { deleteGroup, leaveGroup, restoreGroup } from "@/features/groups/server/service";
import { clearCrew, makeGroup, makeUser, MARCH_1, seedCrew } from "@/test/groups";
import { viewerOf } from "@/test/helpers";
import { owner } from "@/test/owner-db";

import { createEventSchema, updateEventSchema } from "../schema";
import { holdMembership } from "./repository";
import { createEvent, deleteEvent, getEvent, updateEvent } from "./service";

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

describe("an event that was handed over", () => {
  it("can be edited by the new owner, but not moved or hidden", async () => {
    const id = await add(nook, { note: "Nook's address" });
    await leaveGroup(db, nook.id, crew, NOW);
    const other = await makeGroup("Other", [pim.id, mew.id]);
    const seen = await getEvent(db, pim, id, NOW);
    expect(seen).toMatchObject({ canEdit: true, canMove: false });
    const save = (extra: object) =>
      updateEvent(
        db,
        pim,
        id,
        updateEventSchema.parse({
          title: "Hotpot",
          groupId: crew,
          startDate: "2027-03-05",
          updatedAt: seen.updatedAt,
          ...extra,
        }),
        NOW,
      );

    await expect(save({ groupId: other })).rejects.toMatchObject({ code: "NOT_OWNER" });
    await expect(save({ groupId: null })).rejects.toMatchObject({ code: "NOT_OWNER" });
    await expect(save({ hidden: true })).rejects.toMatchObject({ code: "NOT_OWNER" });
    await expect(save({ title: "Moved dinner" })).resolves.toMatchObject({ title: "Moved dinner" });
  });

  it("is refused by the database too", async () => {
    const id = await add(nook);
    await leaveGroup(db, nook.id, crew, NOW);
    await expect(
      scoped(
        db,
        pim.id,
        (tx) => tx.update(events).set({ hidden: true }).where(eq(events.id, id)),
        NOW,
      ),
    ).rejects.toThrow();
  });
});

/** Locks in the order `app_leave_group` does, and runs `write` while the leave is still open. */
async function duringLeave(userId: string, write: () => Promise<unknown>) {
  let writing: Promise<unknown> = Promise.resolve();
  await owner.db.transaction(async (tx) => {
    await tx.execute(sql`select 1 from groups where id = ${crew} for update`);
    const mine = and(eq(groupMembers.groupId, crew), eq(groupMembers.userId, userId));
    await tx.select().from(groupMembers).where(mine).for("update");
    writing = write().then(
      () => "saved",
      (error: { code?: string }) => error.code ?? "failed",
    );
    await tx.execute(sql`select pg_sleep(0.5)`);
    await tx.update(groupMembers).set({ leftAt: NOW }).where(mine);
  });
  return writing;
}

describe("saving an event while its owner is leaving", () => {
  it("waits, then refuses a new event", async () => {
    await expect(duringLeave(nook.id, () => add(nook))).resolves.toBe("NOT_FOUND");
    expect(await owner.db.select().from(events)).toEqual([]);
  });

  it("waits, then refuses an edit, and the leave still hands the event over", async () => {
    const id = await add(nook);
    const { updatedAt } = await getEvent(db, nook, id, NOW);
    const input = updateEventSchema.parse({
      title: "New",
      groupId: crew,
      startDate: "2027-03-05",
      updatedAt,
    });

    const result = duringLeave(nook.id, () => updateEvent(db, nook, id, input, NOW));
    await expect(result).resolves.toBe("NOT_FOUND");
    expect(await rowOf(id)).toMatchObject({ ownerId: pim.id, title: "Hotpot" });
  });

  it("waits, then refuses moving an event into the group", async () => {
    const other = await makeGroup("Other", [nook.id]);
    const id = await add(nook, { groupId: other });
    const { updatedAt } = await getEvent(db, nook, id, NOW);
    const input = updateEventSchema.parse({
      title: "Hotpot",
      groupId: crew,
      startDate: "2027-03-05",
      updatedAt,
    });

    const result = duringLeave(nook.id, () => updateEvent(db, nook, id, input, NOW));
    await expect(result).resolves.toBe("NOT_FOUND");
    expect(await rowOf(id)).toMatchObject({ groupId: other, ownerId: nook.id });
  });

  it("waits, then refuses a delete", async () => {
    const id = await add(nook);
    await expect(duringLeave(nook.id, () => deleteEvent(db, nook.id, id, NOW))).resolves.toBe(
      "NOT_FOUND",
    );
    expect(await rowOf(id)).toMatchObject({ ownerId: pim.id, deletedAt: null });
  });
});

describe("locking a membership", () => {
  it("answers nothing to someone outside the group", async () => {
    const outsider = await makeUser("outsider");
    const held = await scoped(db, outsider, (tx) => holdMembership(tx, crew, nook.id), NOW);
    expect(held).toBe(false);
  });
});

describe("the other ways of having left", () => {
  it("hands over the events of a member a restore could not bring back", async () => {
    const id = await add(nook);
    await deleteGroup(db, pim.id, crew, NOW);
    for (let i = 0; i < config.group.maxPerUser; i++) await makeGroup(`Full ${i}`, [nook.id]);

    await restoreGroup(db, pim.id, crew, NOW);
    expect(await rowOf(id)).toMatchObject({ ownerId: pim.id, createdBy: nook.id });
  });

  it("backfills people who left before the migration", async () => {
    await leaveGroup(db, nook.id, crew, NOW);
    const [old] = await owner.db
      .insert(events)
      .values({
        ownerId: nook.id,
        groupId: crew,
        title: "Old",
        allDay: true,
        startDate: "2027-03-05",
        endDate: "2027-03-05",
      })
      .returning({ id: events.id });
    const migration = readFileSync("drizzle/0022_leaver_events.sql", "utf8");
    const backfill = migration.slice(migration.indexOf("-- Events made before this migration"));

    for (const statement of backfill.split("--> statement-breakpoint")) {
      await owner.db.execute(sql.raw(statement));
    }
    expect(await rowOf(old!.id)).toMatchObject({ ownerId: pim.id, createdBy: nook.id });
  });
});
