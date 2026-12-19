import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import {
  DELETE as unpairRoute,
  GET as getRoute,
  PATCH as patchRoute,
} from "@/app/api/groups/[id]/route";
import { GET as listRoute } from "@/app/api/groups/route";
import { config } from "@/config";
import { getDb } from "@/db/client";
import { groupInvites, groupMembers, groups, users } from "@/db/schema";
import type { Clock } from "@/domain/clock";
import { addDays, addHours } from "@/domain/days";
import { unpairWord } from "@/domain/duo";
import {
  createGroup,
  deleteGroup,
  getGroup,
  listGroups,
  updateGroup,
} from "@/features/groups/server/service";
import { createInvite, joinGroup } from "@/features/invites/server/service";
import { type Account, jsonRequest, signUp } from "@/test/accounts";
import { owner, truncate } from "@/test/owner-db";

import { getMyPerson, startDuo } from "./service";

/** Long enough for a join that is not blocked to finish; the test only fails if it is too short. */
const LOCK_WAIT_MS = 500;
const START = new Date("2026-12-18T00:00:00Z");
let now = START;
const clock: Clock = { now: () => now };
const deps = { db: getDb(), clock };

let pim: Account;
let mew: Account;
let nook: Account;

/** What the route does for a duo: the typed word is checked, then both people leave. */
const unpairDuo = (d: typeof deps, userId: string, groupId: string) =>
  deleteGroup(d.db, userId, groupId, d.clock.now(), unpairWord);

const tokenOf = (url: string) => url.split("/").at(-1)!;
let ipCounter = 0;
const nextIp = () => `10.1.0.${++ipCounter}`;

/** Pim starts the duo and makes its link. */
async function personalLink(account: Account) {
  const { id } = await startDuo(deps.db, account.id, START);
  const { url } = await createInvite(deps, account.id, id, { expiresInDays: 7 });
  return { id, url };
}

const accept = (account: Account, url: string) =>
  joinGroup(deps, account.id, tokenOf(url), nextIp());

async function pair(a: Account, b: Account) {
  const link = await personalLink(a);
  await accept(b, link.url);
  return link.id;
}

const context = (id: string) => ({ params: Promise.resolve({ id }) });
const openRows = (userId: string) =>
  owner.db.select().from(groupMembers).where(eq(groupMembers.userId, userId));

beforeEach(async () => {
  now = START;
  await truncate("users, rate_limits");
  [pim, mew, nook] = [await signUp("pim"), await signUp("mew"), await signUp("nook")];
});

afterAll(async () => {
  await truncate("users, rate_limits");
});

describe("the personal link", () => {
  it("is single use, lasts hours and is made on the duo group", async () => {
    const { id, url } = await personalLink(pim);
    const [row] = await owner.db.select().from(groupInvites);
    expect(row).toMatchObject({ groupId: id, maxUses: 1, usedCount: 0 });
    expect(row!.expiresAt).toEqual(addHours(START, config.duo.inviteHours));
    expect(url).toMatch(/\/join\/[\w-]{22}$/);
    const [group] = await owner.db.select().from(groups).where(eq(groups.id, id));
    expect(group).toMatchObject({ kind: "duo", ownerId: pim.id });
  });

  it("is hidden until someone accepts, and a new link replaces the old one", async () => {
    const first = await personalLink(pim);
    expect(await getMyPerson(deps.db, pim.id, START)).toEqual({
      state: "pending",
      groupId: first.id,
    });
    expect((await listGroups(deps.db, pim.id, START)).groups).toEqual([]);
    const listed = await (await listRoute(jsonRequest("GET", pim.cookie))).json();
    expect(listed.groups).toEqual([]);

    const second = await personalLink(pim);
    expect(second.id).toBe(first.id);
    await expect(accept(mew, first.url)).rejects.toMatchObject({ code: "INVITE_UNAVAILABLE" });
    await accept(mew, second.url);
    expect(await getMyPerson(deps.db, mew.id, START)).toMatchObject({ state: "active" });
  });

  it("works for one visitor; the next sees the expired answer", async () => {
    const { url } = await personalLink(pim);
    expect(await accept(mew, url)).toMatchObject({ joined: true });
    await expect(accept(nook, url)).rejects.toMatchObject({ code: "INVITE_UNAVAILABLE" });
    expect(await getMyPerson(deps.db, nook.id, START)).toEqual({ state: "none" });
  });

  it("expires after the hours are over", async () => {
    const { url } = await personalLink(pim);
    now = addHours(START, config.duo.inviteHours);
    await expect(accept(mew, url)).rejects.toMatchObject({ code: "INVITE_UNAVAILABLE" });
  });

  it("cannot be accepted by the person who made it", async () => {
    const { url } = await personalLink(pim);
    await expect(accept(pim, url)).rejects.toMatchObject({ code: "OWN_LINK" });
    expect(await getMyPerson(deps.db, pim.id, START)).toMatchObject({ state: "pending" });
  });

  it("gives both people each other afterwards", async () => {
    await pair(pim, mew);
    expect(await getMyPerson(deps.db, pim.id, START)).toMatchObject({
      state: "active",
      person: { userId: mew.id, nickname: "mew", displayName: "mew" },
    });
    expect(await getMyPerson(deps.db, mew.id, START)).toMatchObject({
      state: "active",
      person: { userId: pim.id },
    });
    expect((await listGroups(deps.db, pim.id, START)).groups).toMatchObject([{ kind: "duo" }]);
  });

  it("is refused for someone who already has a person", async () => {
    await pair(pim, mew);
    const link = await personalLink(nook);
    await expect(accept(mew, link.url)).rejects.toMatchObject({ code: "HAS_PERSON" });
    await expect(startDuo(deps.db, pim.id, START)).rejects.toMatchObject({ code: "HAS_PERSON" });
    // The refused link stays usable by someone free.
    expect(await accept(await signUp("late"), link.url)).toMatchObject({ joined: true });
  });

  it("does not count a hidden duo toward the limit, and holds the inviter to it on accept", async () => {
    for (let i = 0; i < config.group.maxPerUser - 1; i++) {
      await createGroup(deps.db, pim.id, { name: `Crew ${i}`, color: "group-blue" }, START);
    }
    const link = await personalLink(pim);
    // The pending duo is invisible, so it does not take the 20th place.
    await createGroup(deps.db, pim.id, { name: "Last", color: "group-blue" }, START);
    await expect(accept(mew, link.url)).rejects.toMatchObject({ code: "INVITE_UNAVAILABLE" });
    expect(await getMyPerson(deps.db, mew.id, START)).toEqual({ state: "none" });
  });

  it("does not count a link blocked by the inviter's limit as a wrong guess", async () => {
    for (let i = 0; i < config.group.maxPerUser - 1; i++) {
      await createGroup(deps.db, pim.id, { name: `Crew ${i}`, color: "group-blue" }, START);
    }
    const link = await personalLink(pim);
    await createGroup(deps.db, pim.id, { name: "Last", color: "group-blue" }, START);
    const sameAddress = "10.1.1.1";
    for (let i = 0; i < config.rateLimit.badInviteTokenPerIp.limit + 2; i++) {
      await expect(joinGroup(deps, mew.id, tokenOf(link.url), sameAddress)).rejects.toMatchObject({
        code: "INVITE_UNAVAILABLE",
      });
    }
  });

  it("waits for the inviter's user lock, which is what keeps their group limit exact", async () => {
    const link = await personalLink(pim);
    let release!: () => void;
    const held = new Promise<void>((resolve) => (release = resolve));
    let locked!: () => void;
    const isLocked = new Promise<void>((resolve) => (locked = resolve));
    // Stands in for the inviter creating a group: createGroup holds this same row lock.
    const inviterBusy = owner.db.transaction(async (tx) => {
      await tx.select().from(users).where(eq(users.id, pim.id)).for("update");
      locked();
      await held;
    });
    await isLocked;

    let settled = false;
    const accepting = accept(mew, link.url).finally(() => (settled = true));
    await new Promise((resolve) => setTimeout(resolve, LOCK_WAIT_MS));
    // Without the lock the join would have finished by now.
    expect(settled).toBe(false);

    release();
    await inviterBusy;
    await accepting;
    expect(await getMyPerson(deps.db, mew.id, START)).toMatchObject({ state: "active" });
  });

  it("lets only one of two simultaneous accepts through", async () => {
    const { url } = await personalLink(pim);
    const results = await Promise.allSettled([accept(mew, url), accept(nook, url)]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.find((r) => r.status === "rejected")).toMatchObject({
      reason: { code: "INVITE_UNAVAILABLE" },
    });
  });

  it("gives one person at most one partner when two links are accepted at once", async () => {
    const forPim = await personalLink(pim);
    const forNook = await personalLink(nook);
    const results = await Promise.allSettled([accept(mew, forPim.url), accept(mew, forNook.url)]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.find((r) => r.status === "rejected")).toMatchObject({
      reason: { code: "HAS_PERSON" },
    });
    expect((await openRows(mew.id)).filter((m) => m.leftAt === null)).toHaveLength(1);
  });

  it("settles two people accepting each other's links at the same time", async () => {
    const forPim = await personalLink(pim);
    const forMew = await personalLink(mew);
    await Promise.allSettled([accept(mew, forPim.url), accept(pim, forMew.url)]);
    const [a, b] = [
      await getMyPerson(deps.db, pim.id, START),
      await getMyPerson(deps.db, mew.id, START),
    ];
    expect(a).toMatchObject({ state: "active", person: { userId: mew.id } });
    expect(b).toMatchObject({ state: "active", person: { userId: pim.id } });
  });

  it("is checked by the database too, past the service", async () => {
    await pair(pim, mew);
    const [extra] = await owner.db
      .insert(groups)
      .values({ kind: "duo", name: "Duo", ownerId: pim.id })
      .returning();
    await expect(
      owner.db.insert(groupMembers).values({ groupId: extra!.id, userId: pim.id, role: "owner" }),
    ).rejects.toThrow();
  });
});

describe("the private name", () => {
  const rename = (account: Account, id: string, partnerNickname: string) =>
    patchRoute(jsonRequest("PATCH", account.cookie, { partnerNickname }), context(id));

  it("is seen only by the person who set it, in no response to the other", async () => {
    const id = await pair(pim, mew);
    expect((await rename(pim, id, "  หมีน้อย  ")).status).toBe(200);

    expect(await getMyPerson(deps.db, pim.id, START)).toMatchObject({
      person: { privateName: "หมีน้อย", displayName: "หมีน้อย", nickname: "mew" },
    });
    const everything = JSON.stringify([
      await getMyPerson(deps.db, mew.id, START),
      await getGroup(deps.db, mew.id, id, START),
      await listGroups(deps.db, mew.id, START),
      await (await getRoute(jsonRequest("GET", mew.cookie), context(id))).json(),
      await (await listRoute(jsonRequest("GET", mew.cookie))).json(),
    ]);
    expect(everything).not.toContain("หมีน้อย");
    expect(JSON.stringify(await getGroup(deps.db, pim.id, id, START))).not.toContain("หมีน้อย");
  });

  it("falls back to the profile name when cleared", async () => {
    const id = await pair(pim, mew);
    await rename(pim, id, "หมีน้อย");
    expect((await rename(pim, id, "   ")).status).toBe(200);
    expect(await getMyPerson(deps.db, pim.id, START)).toMatchObject({
      person: { privateName: null, displayName: "mew" },
    });
  });

  it("does not change the other person's own name for you", async () => {
    const id = await pair(pim, mew);
    await rename(pim, id, "หมีน้อย");
    await rename(mew, id, "พี่พิม");
    expect(await getMyPerson(deps.db, pim.id, START)).toMatchObject({
      person: { displayName: "หมีน้อย" },
    });
    expect(await getMyPerson(deps.db, mew.id, START)).toMatchObject({
      person: { displayName: "พี่พิม" },
    });
  });

  it("is not a group name: a duo cannot be renamed", async () => {
    const id = await pair(pim, mew);
    await expect(
      updateGroup(deps.db, pim.id, id, { name: "Us", updatedAt: START }, START),
    ).rejects.toMatchObject({ code: "VALIDATION" });
  });

  it("is limited in length, needs a duo with two people and a member", async () => {
    const id = await pair(pim, mew);
    expect((await rename(pim, id, "x".repeat(config.nickname.max + 1))).status).toBe(400);
    expect((await rename(nook, id, "hi")).status).toBe(404);
    const friends = await createGroup(
      deps.db,
      pim.id,
      { name: "Crew", color: "group-blue" },
      START,
    );
    expect((await rename(pim, friends.id, "hi")).status).toBe(404);
    const pending = await personalLink(nook);
    expect((await rename(nook, pending.id, "hi")).status).toBe(404);
  });
});

describe("removing my person", () => {
  const unpair = (account: Account, id: string, confirm: string = unpairWord) =>
    unpairRoute(jsonRequest("DELETE", account.cookie, { confirm }), context(id));

  it("archives the duo for the keep period and both leave it", async () => {
    const id = await pair(pim, mew);
    await unpairDuo(deps, pim.id, id);
    const [group] = await owner.db.select().from(groups).where(eq(groups.id, id));
    expect(group).toMatchObject({ status: "archived", archivedAt: START });
    expect(group!.purgeAfter).toEqual(addDays(START, config.duo.keepDays));
    expect((await openRows(pim.id))[0]!.leftAt).toEqual(START);
    expect(await getMyPerson(deps.db, mew.id, START)).toEqual({ state: "none" });
    expect((await getRoute(jsonRequest("GET", mew.cookie), context(id))).status).toBe(404);
  });

  it("takes a DELETE with no body for a friends group, and refuses it for a duo", async () => {
    const friends = await createGroup(
      deps.db,
      pim.id,
      { name: "Crew", color: "group-blue" },
      START,
    );
    expect((await unpairRoute(jsonRequest("DELETE", pim.cookie), context(friends.id))).status).toBe(
      200,
    );
    const id = await pair(pim, mew);
    expect((await unpairRoute(jsonRequest("DELETE", pim.cookie), context(id))).status).toBe(400);
    expect((await unpairRoute(jsonRequest("DELETE", pim.cookie, "{"), context(id))).status).toBe(
      400,
    );
  });

  it("answers 200 on the route", async () => {
    const id = await pair(pim, mew);
    expect((await unpair(pim, id)).status).toBe(200);
  });

  it("needs the word, a member, and a duo with two people", async () => {
    const id = await pair(pim, mew);
    expect((await unpair(pim, id, "unpair")).status).toBe(200);
    const again = await pair(pim, nook);
    expect((await unpair(pim, again, "yes")).status).toBe(400);
    expect((await unpair(mew, again)).status).toBe(404);
    const pending = await personalLink(mew);
    await expect(unpairDuo(deps, mew.id, pending.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect((await unpair(pim, "not-an-id")).status).toBe(404);
  });

  it("brings the same pair back within the keep period", async () => {
    const id = await pair(pim, mew);
    await unpairDuo(deps, mew.id, id);
    now = addDays(START, config.duo.keepDays - 1);
    const link = await personalLink(pim);
    expect(await accept(mew, link.url)).toEqual({ groupId: id, joined: true });
    expect(await getMyPerson(deps.db, pim.id, START)).toMatchObject({
      state: "active",
      groupId: id,
    });
    const [group] = await owner.db.select().from(groups).where(eq(groups.id, id));
    expect(group).toMatchObject({ status: "active", archivedAt: null, purgeAfter: null });
    expect(await owner.db.select().from(groups)).toHaveLength(1);
  });

  it("makes a new group for a different person, or after the keep period", async () => {
    const id = await pair(pim, mew);
    await unpairDuo(deps, pim.id, id);
    const withNook = await personalLink(pim);
    await accept(nook, withNook.url);
    expect(withNook.id).not.toBe(id);

    await unpairDuo(deps, pim.id, withNook.id);
    now = addDays(START, config.duo.keepDays + 1);
    const late = await personalLink(pim);
    await accept(mew, late.url);
    expect(late.id).not.toBe(id);
    expect(await getMyPerson(deps.db, mew.id, START)).toMatchObject({ groupId: late.id });
  });

  it("frees both people to add someone else", async () => {
    const id = await pair(pim, mew);
    await unpairDuo(deps, pim.id, id);
    expect(await accept(mew, (await personalLink(nook)).url)).toMatchObject({ joined: true });
  });
});
