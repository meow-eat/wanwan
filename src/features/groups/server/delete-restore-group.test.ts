import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { DELETE as deleteRoute } from "@/app/api/groups/[id]/route";
import { config } from "@/config";
import { getDb } from "@/db/client";
import { groups, users } from "@/db/schema";
import {
  clearCrew,
  currentOwners,
  days,
  groupRow,
  makeGroup,
  makeUser,
  MARCH_1,
  memberRows,
  minutes,
  seedCrew,
} from "@/test/groups";
import { owner } from "@/test/owner-db";

import { deleteGroup, leaveGroup, listGroups, restoreGroup } from "./service";

const db = getDb();
/** Long enough for the restore to reach the row lock the test is holding. */
const RESTORE_REACHES_LOCK_MS = 300;

let pim: string;
let nook: string;
let mew: string;
let crew: string;

beforeEach(async () => {
  ({ pim, nook, mew, crew } = await seedCrew());
});

afterAll(clearCrew);

describe("deleting a group", () => {
  it("archives it for 30 days and gives every membership the same left_at", async () => {
    await leaveGroup(db, mew, crew, days(MARCH_1, -5));
    await deleteGroup(db, pim, crew, MARCH_1);
    expect(await groupRow(crew)).toMatchObject({
      status: "archived",
      archivedAt: MARCH_1,
      purgeAfter: days(MARCH_1, 30),
    });
    const left = Object.fromEntries((await memberRows(crew)).map((m) => [m.userId, m.leftAt]));
    expect(left).toEqual({ [pim]: MARCH_1, [nook]: MARCH_1, [mew]: days(MARCH_1, -5) });
    expect((await listGroups(db, pim, MARCH_1)).groups).toEqual([]);
  });

  it("is for the owner only", async () => {
    await expect(deleteGroup(db, nook, crew, MARCH_1)).rejects.toMatchObject({
      code: "NOT_OWNER",
    });
    const stranger = await makeUser("stranger");
    await expect(deleteGroup(db, stranger, crew, MARCH_1)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    expect((await groupRow(crew)).status).toBe("active");
  });

  it("needs a session over HTTP", async () => {
    const response = await deleteRoute(
      new Request("http://localhost:3000/api/groups/x", {
        method: "DELETE",
        headers: { origin: "http://localhost:3000" },
      }),
      { params: Promise.resolve({ id: crew }) },
    );
    expect(response.status).toBe(401);
  });
});

describe("restoring a group", () => {
  const deletedOnMarch1 = async () => {
    await leaveGroup(db, mew, crew, days(MARCH_1, -5));
    await deleteGroup(db, pim, crew, MARCH_1);
  };

  it("works until 31 March and not after", async () => {
    await deletedOnMarch1();
    const lastMoment = minutes(days(MARCH_1, 30), -1);
    await expect(restoreGroup(db, nook, crew, lastMoment)).rejects.toMatchObject({
      code: "NOT_OWNER",
    });
    await expect(restoreGroup(db, pim, crew, minutes(days(MARCH_1, 30), 1))).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(restoreGroup(db, pim, crew, lastMoment)).resolves.toMatchObject({
      group: { status: "active", role: "owner" },
    });
  });

  it("brings back who was in it at deletion, not who left earlier", async () => {
    await deletedOnMarch1();
    const { group, skipped } = await restoreGroup(db, pim, crew, days(MARCH_1, 2));
    expect(skipped).toBe(0);
    expect(group.members.map((m) => m.userId)).toEqual([pim, nook]);
    expect(await groupRow(crew)).toMatchObject({ archivedAt: null, purgeAfter: null });
    expect((await currentOwners(crew)).map((m) => m.userId)).toEqual([pim]);
    expect((await listGroups(db, mew, MARCH_1)).groups).toEqual([]);
    expect((await listGroups(db, nook, MARCH_1)).groups.map((g) => g.id)).toEqual([crew]);
  });

  it("leaves out a member who has reached the group limit since", async () => {
    await deletedOnMarch1();
    for (let i = 0; i < config.group.maxPerUser; i++) await makeGroup(`Other ${i}`, [nook]);
    const { group, skipped } = await restoreGroup(db, pim, crew, days(MARCH_1, 2));
    expect(skipped).toBe(1);
    expect(group.members.map((m) => m.userId)).toEqual([pim]);
  });

  it("stops when the owner is at the group limit", async () => {
    await deletedOnMarch1();
    for (let i = 0; i < config.group.maxPerUser; i++) await makeGroup(`Other ${i}`, [pim]);
    await expect(restoreGroup(db, pim, crew, days(MARCH_1, 2))).rejects.toMatchObject({
      code: "GROUP_LIMIT",
    });
    expect((await groupRow(crew)).status).toBe("archived");
  });

  it("refuses a group that is not archived", async () => {
    await expect(restoreGroup(db, pim, crew, MARCH_1)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });
});

describe("restoring while a join holds a member", () => {
  // app_join_invite and createGroup lock the user row, then the group row. A restore that took
  // them the other way round would wait for the join, which waits for the restore: a deadlock.
  it("takes the member before the group, like a join does", async () => {
    await deleteGroup(db, pim, crew, MARCH_1);
    let restoring!: ReturnType<typeof restoreGroup>;
    await owner.db.transaction(async (tx) => {
      await tx.select().from(users).where(eq(users.id, nook)).for("update");
      restoring = restoreGroup(db, pim, crew, days(MARCH_1, 1));
      restoring.catch(() => undefined); // judged below; keeps a failure from going unhandled
      await new Promise((resolve) => setTimeout(resolve, RESTORE_REACHES_LOCK_MS));
      // With the old order the restore already holds the group, and this is a deadlock.
      await tx.select().from(groups).where(eq(groups.id, crew)).for("update");
    });
    await expect(restoring).resolves.toMatchObject({ group: { status: "active" } });
  });
});
