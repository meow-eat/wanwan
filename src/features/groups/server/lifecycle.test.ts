import { and, eq, isNull } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { DELETE as deleteRoute } from "@/app/api/groups/[id]/route";
import { config } from "@/config";
import { getDb } from "@/db/client";
import { groupInvites, groupMembers, groups, users } from "@/db/schema";
import { scope } from "@/db/scope";
import { createInvite, joinGroup, previewInvite } from "@/features/invites/server/service";
import { owner, truncate } from "@/test/owner-db";

import {
  deleteGroup,
  getGroup,
  leaveGroup,
  listArchivedGroups,
  listGroups,
  restoreGroup,
  updateGroup,
} from "./service";

const MARCH_1 = new Date("2027-03-01T10:00:00Z");
const minutes = (from: Date, n: number) => new Date(from.getTime() + n * 60_000);
const days = (from: Date, n: number) => minutes(from, n * 24 * 60);
const db = getDb();

async function makeUser(username: string) {
  const [user] = await owner.db
    .insert(users)
    .values({
      username,
      nickname: username,
      passwordHash: "x",
      recoveryCodeHash: "x",
      timezone: "Asia/Bangkok",
    })
    .returning({ id: users.id });
  return user!.id;
}

/** The first user owns it; the others joined in the order given, a day apart. */
async function makeGroup(name: string, [ownerId, ...others]: string[]) {
  const [group] = await owner.db
    .insert(groups)
    .values({ kind: "friends", name, ownerId: ownerId! })
    .returning({ id: groups.id });
  const groupId = group!.id;
  const joined = (day: number) => days(new Date("2027-01-01T00:00:00Z"), day);
  await owner.db
    .insert(groupMembers)
    .values([
      { groupId, userId: ownerId!, role: "owner", joinedAt: joined(0) },
      ...others.map((userId, i) => ({ groupId, userId, joinedAt: joined(i + 1) })),
    ]);
  return groupId;
}

const memberRows = (groupId: string) =>
  owner.db.select().from(groupMembers).where(eq(groupMembers.groupId, groupId));
const groupRow = async (groupId: string) =>
  (await owner.db.select().from(groups).where(eq(groups.id, groupId)))[0]!;
const currentOwners = (groupId: string) =>
  owner.db
    .select()
    .from(groupMembers)
    .where(
      and(
        eq(groupMembers.groupId, groupId),
        eq(groupMembers.role, "owner"),
        isNull(groupMembers.leftAt),
      ),
    );

let pim: string;
let nook: string;
let mew: string;
let crew: string;

beforeEach(async () => {
  await truncate("users, rate_limits");
  [pim, nook, mew] = [await makeUser("pim"), await makeUser("nook"), await makeUser("mew")];
  crew = await makeGroup("Weekend crew", [pim, nook, mew]);
});

afterAll(async () => {
  await truncate("users, rate_limits");
});

describe("leaving a group", () => {
  it("lets a member go while the others keep the group", async () => {
    await expect(leaveGroup(db, nook, crew, MARCH_1)).resolves.toEqual({ archived: false });
    expect((await listGroups(db, nook)).groups).toEqual([]);
    await expect(getGroup(db, nook, crew, MARCH_1)).rejects.toMatchObject({ code: "NOT_FOUND" });
    const seen = await getGroup(db, mew, crew, MARCH_1);
    expect(seen.members.map((m) => m.userId)).toEqual([pim, mew]);
    expect((await groupRow(crew)).status).toBe("active");
  });

  it("hands the group to the longest-standing member when the owner leaves", async () => {
    await leaveGroup(db, pim, crew, MARCH_1);
    expect((await groupRow(crew)).ownerId).toBe(nook);
    expect((await currentOwners(crew)).map((m) => m.userId)).toEqual([nook]);
    expect((await getGroup(db, nook, crew, MARCH_1)).role).toBe("owner");
    expect((await getGroup(db, mew, crew, MARCH_1)).role).toBe("member");
  });

  it("archives the group when the last member leaves", async () => {
    await leaveGroup(db, nook, crew, MARCH_1);
    await leaveGroup(db, mew, crew, MARCH_1);
    await expect(leaveGroup(db, pim, crew, MARCH_1)).resolves.toEqual({ archived: true });
    expect(await groupRow(crew)).toMatchObject({
      status: "archived",
      archivedAt: MARCH_1,
      purgeAfter: days(MARCH_1, config.group.archiveDays),
    });
    // The last one out can still bring it back.
    await expect(restoreGroup(db, pim, crew, days(MARCH_1, 1))).resolves.toMatchObject({
      skipped: 0,
    });
  });

  it("refuses someone who is not in the group", async () => {
    const stranger = await makeUser("stranger");
    await expect(leaveGroup(db, stranger, crew, MARCH_1)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await leaveGroup(db, nook, crew, MARCH_1);
    await expect(leaveGroup(db, nook, crew, MARCH_1)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("keeps exactly one owner when the owner and the next member leave together", async () => {
    for (let round = 0; round < 5; round++) {
      const trio = await makeGroup(`Round ${round}`, [pim, nook, mew]);
      await Promise.all([leaveGroup(db, pim, trio, MARCH_1), leaveGroup(db, nook, trio, MARCH_1)]);
      expect((await groupRow(trio)).ownerId).toBe(mew);
      expect((await currentOwners(trio)).map((m) => m.userId)).toEqual([mew]);
      expect((await memberRows(trio)).filter((m) => !m.leftAt).map((m) => m.userId)).toEqual([mew]);
    }
  });
});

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
    expect((await listGroups(db, pim)).groups).toEqual([]);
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
    expect((await listGroups(db, mew)).groups).toEqual([]);
    expect((await listGroups(db, nook)).groups.map((g) => g.id)).toEqual([crew]);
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

describe("when everyone leaves in the same instant", () => {
  // The rule used to be left_at = archived_at, which cannot tell these two apart.
  it("keeps the earlier leavers out of the archive and out of a restore", async () => {
    await leaveGroup(db, nook, crew, MARCH_1);
    await leaveGroup(db, mew, crew, MARCH_1);
    await leaveGroup(db, pim, crew, MARCH_1);
    for (const userId of [nook, mew]) {
      await expect(getGroup(db, userId, crew, MARCH_1)).rejects.toMatchObject({
        code: "NOT_FOUND",
      });
      expect(await listArchivedGroups(db, userId, MARCH_1)).toEqual([]);
    }
    const { group } = await restoreGroup(db, pim, crew, days(MARCH_1, 1));
    expect(group.members.map((m) => m.userId)).toEqual([pim]);
  });

  it("starts clean when a restored group is archived again", async () => {
    await deleteGroup(db, pim, crew, MARCH_1);
    await restoreGroup(db, pim, crew, days(MARCH_1, 1));
    await leaveGroup(db, nook, crew, days(MARCH_1, 2));
    await deleteGroup(db, pim, crew, days(MARCH_1, 2));
    const flagged = (await memberRows(crew)).filter((m) => m.leftWithGroup).map((m) => m.userId);
    expect(flagged.sort()).toEqual([pim, mew].sort());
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
