import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { getDb } from "@/db/client";
import { groupInvites, groups } from "@/db/schema";
import { scope, scoped } from "@/db/scope";
import { createInvite, joinGroup, previewInvite } from "@/features/invites/server/service";
import { clearCrew, days, groupRow, makeUser, MARCH_1, seedCrew } from "@/test/groups";
import { owner } from "@/test/owner-db";

import {
  deleteGroup,
  getGroup,
  leaveGroup,
  listArchivedGroups,
  restoreGroup,
  updateGroup,
} from "./service";

const db = getDb();

let pim: string;
let nook: string;
let mew: string;
let crew: string;

beforeEach(async () => {
  ({ pim, nook, mew, crew } = await seedCrew());
});

afterAll(clearCrew);

describe("the archive", () => {
  beforeEach(async () => {
    await leaveGroup(db, mew, crew, days(MARCH_1, -5));
    await deleteGroup(db, pim, crew, MARCH_1);
  });

  it("opens read-only for those who were in it at deletion", async () => {
    for (const userId of [pim, nook]) {
      const group = await getGroup(db, userId, crew, days(MARCH_1, 10));
      expect(group.status).toBe("archived");
      expect(group.members.map((m) => m.userId)).toEqual([pim, nook]);
    }
    expect((await listArchivedGroups(db, nook, days(MARCH_1, 10))).map((g) => g.id)).toEqual([
      crew,
    ]);
  });

  it("hides it from someone who left before, from strangers and after 30 days", async () => {
    const stranger = await makeUser("stranger");
    for (const userId of [mew, stranger]) {
      await expect(getGroup(db, userId, crew, MARCH_1)).rejects.toMatchObject({
        code: "NOT_FOUND",
      });
      expect(await listArchivedGroups(db, userId, MARCH_1)).toEqual([]);
    }
    await expect(getGroup(db, nook, crew, days(MARCH_1, 31))).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    expect(await listArchivedGroups(db, nook, days(MARCH_1, 31))).toEqual([]);
  });

  it("rejects every write", async () => {
    const now = days(MARCH_1, 1);
    await expect(updateGroup(db, pim, crew, { name: "New name" }, now)).rejects.toMatchObject({
      code: "GROUP_ARCHIVED",
    });
    await expect(updateGroup(db, nook, crew, { color: "group-blue" }, now)).rejects.toMatchObject({
      code: "GROUP_ARCHIVED",
    });
    await expect(leaveGroup(db, nook, crew, now)).rejects.toMatchObject({
      code: "GROUP_ARCHIVED",
    });
    await expect(deleteGroup(db, pim, crew, now)).rejects.toMatchObject({
      code: "GROUP_ARCHIVED",
    });
    expect((await groupRow(crew)).name).toBe("Weekend crew");
  });

  it("does not make invite links for it", async () => {
    const clock = { now: () => days(MARCH_1, 1) };
    await expect(
      createInvite({ db, clock }, pim, crew, { expiresInDays: 7 }),
    ).rejects.toMatchObject({ code: "GROUP_ARCHIVED" });
  });
});

describe("invite links of a deleted group", () => {
  const clock = { now: () => days(MARCH_1, -1) };
  const deps = { db, clock };
  const revokedAt = async () =>
    (await owner.db.select().from(groupInvites).where(eq(groupInvites.groupId, crew)))[0]!
      .revokedAt;
  const tokenOf = (url: string) => url.split("/").at(-1)!;

  it("stops working when the owner deletes the group", async () => {
    const { url } = await createInvite(deps, pim, crew, { expiresInDays: 30 });
    const stranger = await makeUser("stranger");
    await deleteGroup(db, pim, crew, MARCH_1);
    expect(await revokedAt()).toEqual(MARCH_1);
    await expect(joinGroup(deps, stranger, tokenOf(url), "10.0.0.1")).rejects.toMatchObject({
      code: "INVITE_UNAVAILABLE",
    });
    await expect(previewInvite(deps, tokenOf(url), "10.0.0.2")).rejects.toMatchObject({
      code: "INVITE_UNAVAILABLE",
    });
  });

  it("stops working when the last member leaves", async () => {
    await createInvite(deps, pim, crew, { expiresInDays: 30 });
    await leaveGroup(db, nook, crew, MARCH_1);
    await leaveGroup(db, mew, crew, MARCH_1);
    expect(await revokedAt()).toBeNull();
    await leaveGroup(db, pim, crew, MARCH_1);
    expect(await revokedAt()).toEqual(MARCH_1);
  });

  it("stays revoked after a restore: the owner makes a new link", async () => {
    await createInvite(deps, pim, crew, { expiresInDays: 30 });
    await deleteGroup(db, pim, crew, MARCH_1);
    await restoreGroup(db, pim, crew, days(MARCH_1, 1));
    expect(await revokedAt()).toEqual(MARCH_1);
  });
});

describe("the 30 day cut-off", () => {
  it("applies to any query written with `visible`, not only the group readers", async () => {
    await deleteGroup(db, pim, crew, MARCH_1);
    const idsFor = async (userId: string, now: Date) =>
      (await owner.db.select({ id: groups.id }).from(groups).where(scope(userId, now).groups)).map(
        (g) => g.id,
      );
    expect(await idsFor(nook, days(MARCH_1, 29))).toEqual([crew]);
    expect(await idsFor(nook, days(MARCH_1, 31))).toEqual([]);
  });
});

describe("the 30 day cut-off in the database", () => {
  it("hides an expired archive from a query that forgets its own conditions", async () => {
    await deleteGroup(db, pim, crew, MARCH_1);
    const readAll = (now: Date) => scoped(db, nook, (tx) => tx.select().from(groups), now);
    expect(await readAll(days(MARCH_1, 29))).toHaveLength(1);
    expect(await readAll(days(MARCH_1, 31))).toEqual([]);
  });
});
