import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { config } from "@/config";
import { getDb } from "@/db/client";
import { specialDays } from "@/db/schema";
import { scoped } from "@/db/scope";
import { unpairWord } from "@/domain/duo";
import { deleteGroup } from "@/features/groups/server/service";
import { clearCrew, makeDuo, makeUser, MARCH_1 } from "@/test/groups";
import { owner } from "@/test/owner-db";

import {
  createSpecialDay,
  deleteSpecialDay,
  getSpecialDay,
  listSpecialDays,
  specialDaysBetween,
  updateSpecialDay,
} from "./service";

const db = getDb();
const NOW = MARCH_1;
const NO_SUCH_ID = "00000000-0000-4000-8000-000000000000";

let pim: string;
let mew: string;
let nook: string;
let duo: string;

beforeEach(async () => {
  await clearCrew();
  [pim, mew, nook] = [await makeUser("pim"), await makeUser("mew"), await makeUser("nook")];
  duo = await makeDuo([pim, mew]);
});

afterAll(clearCrew);

const add = (
  userId: string,
  input: Partial<Parameters<typeof createSpecialDay>[2]> & { name: string },
) =>
  createSpecialDay(
    db,
    userId,
    { kind: "birthday", date: "1995-02-14", repeat: "yearly", ...input },
    NOW,
  );

const namesFor = async (userId: string) =>
  (await listSpecialDays(db, userId, NOW)).days.map((day) => day.name);

describe("who can read a special day", () => {
  it("keeps a birthday to the person who added it", async () => {
    const birthday = await add(pim, { name: "Mew's birthday" });
    expect(await namesFor(pim)).toEqual(["Mew's birthday"]);
    expect(await namesFor(mew)).toEqual([]);
    await expect(getSpecialDay(db, mew, birthday.id, NOW)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("shows an anniversary to both people of the duo and to nobody else", async () => {
    const day = await add(pim, { kind: "anniversary", name: "Us", date: "2024-11-30" });
    expect(day.shared).toBe(true);
    expect(await namesFor(pim)).toEqual(["Us"]);
    expect(await namesFor(mew)).toEqual(["Us"]);
    expect(await namesFor(nook)).toEqual([]);
    await expect(getSpecialDay(db, nook, day.id, NOW)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("lets either person of the duo edit and delete an anniversary", async () => {
    const day = await add(pim, { kind: "anniversary", name: "Us", date: "2024-11-30" });
    const edited = await updateSpecialDay(
      db,
      mew,
      day.id,
      { name: "Our day", updatedAt: day.updatedAt },
      NOW,
    );
    expect(edited.name).toBe("Our day");
    await deleteSpecialDay(db, mew, day.id, NOW);
    expect(await namesFor(pim)).toEqual([]);
  });

  it("answers 404, not 403, when someone else tries to edit or delete a birthday", async () => {
    const day = await add(pim, { name: "Secret" });
    await expect(
      updateSpecialDay(db, mew, day.id, { name: "x", updatedAt: day.updatedAt }, NOW),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(deleteSpecialDay(db, mew, day.id, NOW)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(getSpecialDay(db, pim, NO_SUCH_ID, NOW)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(getSpecialDay(db, pim, "not-an-id", NOW)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    expect(await namesFor(pim)).toEqual(["Secret"]);
  });

  it("makes an anniversary unreadable after My person is removed", async () => {
    const day = await add(pim, { kind: "anniversary", name: "Us", date: "2024-11-30" });
    await deleteGroup(db, pim, duo, NOW, unpairWord);
    expect(await namesFor(pim)).toEqual([]);
    expect(await namesFor(mew)).toEqual([]);
    await expect(getSpecialDay(db, mew, day.id, NOW)).rejects.toMatchObject({ code: "NOT_FOUND" });
    // The row is kept for the keep period, so pairing the same two people again brings it back.
    expect(await owner.db.select().from(specialDays)).toHaveLength(1);
  });
});

describe("adding", () => {
  it("refuses an anniversary when there is no person", async () => {
    await expect(add(nook, { kind: "anniversary", name: "Us" })).rejects.toMatchObject({
      code: "VALIDATION",
      details: { fields: { kind: "invalid" } },
    });
  });

  it("tells the form whether an anniversary can be added", async () => {
    expect((await listSpecialDays(db, pim, NOW)).hasPerson).toBe(true);
    expect((await listSpecialDays(db, nook, NOW)).hasPerson).toBe(false);
  });

  it("refuses the 51st special day of a person and counts each person on their own", async () => {
    for (let i = 0; i < config.specialDay.maxPerOwner; i += 1) await add(pim, { name: `Day ${i}` });
    await expect(add(pim, { name: "One more" })).rejects.toMatchObject({
      code: "SPECIAL_DAY_LIMIT",
    });
    await expect(add(mew, { name: "Mine" })).resolves.toMatchObject({ name: "Mine" });
    // A duo has its own allowance, apart from what either person has of their own.
    await expect(add(pim, { kind: "anniversary", name: "Us" })).resolves.toMatchObject({
      shared: true,
    });
  });

  it("does not let two parallel adds pass the limit", async () => {
    for (let i = 0; i < config.specialDay.maxPerOwner - 1; i += 1)
      await add(pim, { name: `D${i}` });
    const results = await Promise.allSettled([add(pim, { name: "a" }), add(pim, { name: "b" })]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(await namesFor(pim)).toHaveLength(config.specialDay.maxPerOwner);
  });
});

describe("editing", () => {
  it("refuses a stale save", async () => {
    const day = await add(pim, { name: "Old" });
    await updateSpecialDay(db, pim, day.id, { name: "New", updatedAt: day.updatedAt }, NOW);
    await expect(
      updateSpecialDay(db, pim, day.id, { name: "Other", updatedAt: day.updatedAt }, NOW),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("does not change who owns it", async () => {
    const day = await add(pim, { name: "Mine" });
    await updateSpecialDay(db, pim, day.id, { repeat: "monthly", updatedAt: day.updatedAt }, NOW);
    const [row] = await owner.db.select().from(specialDays);
    expect(row).toMatchObject({ ownerId: pim, groupId: null, createdBy: pim, repeat: "monthly" });
  });
});

describe("the database rule on owners", () => {
  it("refuses a birthday that belongs to a group", async () => {
    await expect(
      owner.db.insert(specialDays).values({
        groupId: duo,
        kind: "birthday",
        name: "x",
        date: "2024-01-01",
        repeat: "once",
        createdBy: pim,
      }),
    ).rejects.toThrow();
  });
});

describe("special days between two dates", () => {
  it("lists each day it falls on, soonest first, and only for people who may read them", async () => {
    await add(pim, { name: "Mew's birthday", date: "1995-03-05" });
    await add(pim, { name: "Monthsary", kind: "other", date: "2026-01-31", repeat: "monthly" });
    await add(mew, { name: "Not for Pim", date: "1990-03-02" });
    const found = await specialDaysBetween(db, pim, { from: "2027-02-20", to: "2027-03-10" }, NOW);
    expect(found.map((day) => `${day.date} ${day.name}`)).toEqual([
      "2027-02-28 Monthsary",
      "2027-03-05 Mew's birthday",
    ]);
  });

  it("refuses a window longer than a calendar view", async () => {
    await expect(
      specialDaysBetween(db, pim, { from: "2027-01-01", to: "2030-01-01" }, NOW),
    ).rejects.toMatchObject({ code: "VALIDATION" });
  });
});

describe("row level security", () => {
  const refused = { cause: { message: expect.stringMatching(/row-level security/) } };
  const rows = (userId: string) => scoped(db, userId, (tx) => tx.select().from(specialDays), NOW);

  it("shows another person's birthday to nobody, even by a raw query", async () => {
    await add(pim, { name: "Secret" });
    await add(pim, { kind: "anniversary", name: "Us", date: "2024-11-30" });
    expect((await rows(mew)).map((row) => row.name)).toEqual(["Us"]);
    expect(await rows(nook)).toEqual([]);
  });

  it("stops someone writing a day for another person or another duo", async () => {
    const values = { kind: "birthday", name: "x", date: "2024-01-01", repeat: "once" } as const;
    await expect(
      scoped(
        db,
        nook,
        (tx) => tx.insert(specialDays).values({ ...values, ownerId: pim, createdBy: nook }),
        NOW,
      ),
    ).rejects.toMatchObject(refused);
    await expect(
      scoped(
        db,
        nook,
        (tx) =>
          tx
            .insert(specialDays)
            .values({ ...values, kind: "anniversary", groupId: duo, createdBy: nook }),
        NOW,
      ),
    ).rejects.toMatchObject(refused);
  });

  it("changes and deletes nothing of someone else's by a raw query", async () => {
    await add(pim, { name: "Mine" });
    const changed = await scoped(
      db,
      mew,
      (tx) => tx.update(specialDays).set({ name: "Hacked" }).returning(),
      NOW,
    );
    expect(changed).toEqual([]);
    const gone = await scoped(db, mew, (tx) => tx.delete(specialDays).returning(), NOW);
    expect(gone).toEqual([]);
    expect(await namesFor(pim)).toEqual(["Mine"]);
  });

  it("hides an anniversary once the duo is removed, even by a raw query", async () => {
    await add(pim, { kind: "anniversary", name: "Us", date: "2024-11-30" });
    await deleteGroup(db, pim, duo, NOW, unpairWord);
    expect(await rows(pim)).toEqual([]);
    expect(await rows(mew)).toEqual([]);
  });

  it("never lets the owner, kind or creator change", async () => {
    const day = await add(pim, { name: "Mine" });
    for (const change of [{ ownerId: mew }, { kind: "other" as const }, { createdBy: mew }]) {
      await expect(
        scoped(
          db,
          pim,
          (tx) => tx.update(specialDays).set(change).where(eq(specialDays.id, day.id)),
          NOW,
        ),
      ).rejects.toThrow();
    }
  });
});
