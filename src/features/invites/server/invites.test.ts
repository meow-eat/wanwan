import { and, eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

import { POST as createRoute } from "@/app/api/groups/[id]/invites/route";
import { DELETE as revokeRoute } from "@/app/api/invites/[id]/route";
import { GET as previewRoute, POST as joinRoute } from "@/app/api/join/[token]/route";
import { config } from "@/config";
import { getDb } from "@/db/client";
import { groupInvites, groupMembers, groups, users } from "@/db/schema";
import type { Clock } from "@/domain/clock";
import { addDays } from "@/domain/days";
import { sha256Hex } from "@/features/auth/server/secrets";
import { createGroup } from "@/features/groups/server/service";
import { UNKNOWN_IP } from "@/lib/http";
import { type Account, jsonRequest, signUp } from "@/test/accounts";
import { owner, truncate } from "@/test/owner-db";

import { inviteTokenSchema } from "../schema";
import { recordBadToken } from "./limits";
import { createInvite, joinGroup, listInvites, previewInvite, revokeInvite } from "./service";

const START = new Date("2026-12-18T00:00:00Z");
let now = START;
const clock: Clock = { now: () => now };
const deps = { db: getDb(), clock };
const { maxMembers, maxPerUser } = config.group;

let pim: Account;
let nook: Account;
let mew: Account;
let crew: string;

const makeGroup = async (account: Account, name = "Weekend crew") =>
  (await createGroup(getDb(), account.id, { name, color: "group-blue" }, START)).id;

const tokenOf = (url: string) => url.split("/").at(-1)!;
const ip = (n: number) => `10.0.0.${n}`;

async function addMembers(groupId: string, count: number) {
  const rows = await owner.db
    .insert(users)
    .values(
      Array.from({ length: count }, (_, i) => ({
        username: `filler_${groupId.slice(0, 4)}_${i}`,
        nickname: "Filler",
        passwordHash: "x",
        recoveryCodeHash: "x",
        timezone: "Asia/Bangkok",
      })),
    )
    .returning({ id: users.id });
  await owner.db.insert(groupMembers).values(rows.map((u) => ({ groupId, userId: u.id })));
}

const invite = async (days = 7) =>
  (await createInvite(deps, pim.id, crew, { expiresInDays: days })).url;

const joined = (account: Account, url: string, address = ip(1)) =>
  joinGroup(deps, account.id, tokenOf(url), address);

const memberRows = (userId: string) =>
  owner.db.select().from(groupMembers).where(eq(groupMembers.userId, userId));

beforeEach(async () => {
  now = START;
  // The routes read the system clock: without this a link made at START expires on a real date.
  vi.useFakeTimers({ toFake: ["Date"], now: START });
  await truncate("users, rate_limits");
  [pim, nook, mew] = [await signUp("pim"), await signUp("nook"), await signUp("mew")];
  crew = await makeGroup(pim);
});

afterAll(async () => {
  vi.useRealTimers();
  await truncate("users, rate_limits");
});

describe("creating a link", () => {
  it("returns the full URL once and stores only its hash", async () => {
    const created = await createInvite(deps, pim.id, crew, { expiresInDays: 7 });
    const token = tokenOf(created.url);
    expect(created.url).toBe(`http://localhost:3000/join/${token}`);
    expect(Buffer.from(token, "base64url")).toHaveLength(config.invite.tokenBytes);
    expect(inviteTokenSchema.safeParse(token).success).toBe(true);

    const [row] = await owner.db.select().from(groupInvites);
    expect(row).toMatchObject({ tokenHash: sha256Hex(token), createdBy: pim.id, usedCount: 0 });
    expect(JSON.stringify(row)).not.toContain(token);
    expect(row!.expiresAt).toEqual(addDays(START, 7));
    expect(row!.maxUses).toBeNull();
  });

  it.each(config.invite.expiryDays)("lasts %i days when asked", async (days) => {
    await createInvite(deps, pim.id, crew, { expiresInDays: days });
    const [row] = await owner.db.select().from(groupInvites);
    expect(row!.expiresAt).toEqual(addDays(START, days));
  });

  it("only the owner can create, list or revoke", async () => {
    const url = await invite();
    await joined(nook, url);
    await expect(createInvite(deps, nook.id, crew, { expiresInDays: 7 })).rejects.toMatchObject({
      code: "NOT_OWNER",
    });
    await expect(listInvites(deps, nook.id, crew)).rejects.toMatchObject({ code: "NOT_OWNER" });
    await expect(createInvite(deps, mew.id, crew, { expiresInDays: 7 })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });

    const [row] = await owner.db.select().from(groupInvites);
    await expect(revokeInvite(deps, nook.id, row!.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(revokeInvite(deps, mew.id, row!.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect((await listInvites(deps, pim.id, crew)).map((i) => i.id)).toEqual([row!.id]);
  });

  it("refuses a duo group that already has two people", async () => {
    await owner.db.update(groups).set({ kind: "duo" }).where(eq(groups.id, crew));
    await owner.db.insert(groupMembers).values({ groupId: crew, userId: nook.id });
    await expect(createInvite(deps, pim.id, crew, { expiresInDays: 7 })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("is checked at the route, with a session and an allowed expiry", async () => {
    const params = { params: Promise.resolve({ id: crew }) };
    const bad = await createRoute(jsonRequest("POST", pim.cookie, { expiresInDays: 3 }), params);
    expect(bad.status).toBe(400);
    const anonymous = await createRoute(jsonRequest("POST", "", {}), params);
    expect(anonymous.status).toBe(401);
    const ok = await createRoute(jsonRequest("POST", pim.cookie, {}), params);
    expect(ok.status).toBe(201);
    const { invite: made } = await ok.json();

    const days = (Date.parse(made.expiresAt) - Date.now()) / addDays(new Date(0), 1).getTime();
    expect(days).toBeCloseTo(config.invite.defaultExpiryDays, 2);

    const gone = await revokeRoute(jsonRequest("DELETE", pim.cookie), {
      params: Promise.resolve({ id: made.id }),
    });
    expect(gone.status).toBe(200);
  });
});

describe("the preview", () => {
  it("shows the group name, inviter and member count, and nothing else", async () => {
    const url = await invite();
    const response = await previewRoute(jsonRequest("GET", ""), {
      params: Promise.resolve({ token: tokenOf(url) }),
    });
    expect(await response.json()).toEqual({
      invite: { groupName: "Weekend crew", inviterNickname: "pim", memberCount: 1 },
    });
  });

  it("tells a current member which group to open", async () => {
    const url = await invite();
    expect(await previewInvite(deps, tokenOf(url), ip(1), pim.id)).toMatchObject({
      memberGroupId: crew,
    });
    expect(await previewInvite(deps, tokenOf(url), ip(1), nook.id)).toMatchObject({
      memberGroupId: null,
    });
  });

  it("marks a full group", async () => {
    const url = await invite();
    await addMembers(crew, maxMembers - 1);
    expect(await previewInvite(deps, tokenOf(url), ip(1))).toMatchObject({ isFull: true });
  });
});

describe("joining", () => {
  it("lets many people in until the link ends, counting each", async () => {
    const url = await invite();
    expect(await joined(nook, url)).toEqual({ groupId: crew, joined: true });
    expect(await joined(mew, url)).toEqual({ groupId: crew, joined: true });
    const [row] = await owner.db.select().from(groupInvites);
    expect(row!.usedCount).toBe(2);
    expect(await memberRows(nook.id)).toMatchObject([{ role: "member", leftAt: null }]);
  });

  it("sends a current member to the group without counting a use", async () => {
    const url = await invite();
    await joined(nook, url);
    expect(await joined(nook, url)).toEqual({ groupId: crew, joined: false });
    expect(await joined(pim, url)).toEqual({ groupId: crew, joined: false });
    const [row] = await owner.db.select().from(groupInvites);
    expect(row!.usedCount).toBe(1);
  });

  it("brings back someone who left, in the same row", async () => {
    const url = await invite();
    await joined(nook, url);
    await owner.db
      .update(groupMembers)
      .set({ leftAt: START })
      .where(and(eq(groupMembers.userId, nook.id), eq(groupMembers.groupId, crew)));
    expect(await joined(nook, url)).toEqual({ groupId: crew, joined: true });
    expect(await memberRows(nook.id)).toMatchObject([{ leftAt: null }]);
  });

  it("answers the same for unknown, expired, revoked and archived links", async () => {
    const expired = await invite(1);
    const revoked = await invite();
    const archived = await createInvite(deps, pim.id, await makeGroup(pim, "Other"), {
      expiresInDays: 7,
    });
    const [revokedRow] = await owner.db
      .select()
      .from(groupInvites)
      .where(eq(groupInvites.tokenHash, sha256Hex(tokenOf(revoked))));
    await revokeInvite(deps, pim.id, revokedRow!.id);
    await owner.db.update(groups).set({ status: "archived" }).where(eq(groups.name, "Other"));
    now = addDays(START, 2);

    const unknown = `${"A".repeat(22)}`;
    for (const token of [tokenOf(expired), tokenOf(revoked), tokenOf(archived.url), unknown]) {
      await expect(joinGroup(deps, nook.id, token, ip(2))).rejects.toMatchObject({
        code: "INVITE_UNAVAILABLE",
        details: {},
      });
      await expect(previewInvite(deps, token, ip(3))).rejects.toMatchObject({
        code: "INVITE_UNAVAILABLE",
      });
    }
    expect(await memberRows(nook.id)).toEqual([]);
  });

  it("stops at the last free place when two join at once", async () => {
    const url = await invite();
    await addMembers(crew, maxMembers - 2);
    const results = await Promise.allSettled([joined(nook, url), joined(mew, url)]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const failed = results.find((r) => r.status === "rejected");
    expect(failed).toMatchObject({ reason: { code: "GROUP_FULL" } });
    const active = await owner.db.select().from(groupMembers).where(eq(groupMembers.groupId, crew));
    expect(active).toHaveLength(maxMembers);
  });

  it("refuses someone who is in the most groups allowed", async () => {
    const url = await invite();
    for (let i = 0; i < maxPerUser; i++) await makeGroup(nook, `Group ${i}`);
    await expect(joined(nook, url)).rejects.toMatchObject({ code: "GROUP_LIMIT" });
    await expect(joined(nook, url)).rejects.toMatchObject({ code: "GROUP_LIMIT" });
  });

  it("needs a session at the route", async () => {
    const url = await invite();
    const params = { params: Promise.resolve({ token: tokenOf(url) }) };
    expect((await joinRoute(jsonRequest("POST", ""), params)).status).toBe(401);
    const ok = await joinRoute(jsonRequest("POST", nook.cookie), params);
    expect(await ok.json()).toEqual({ groupId: crew, joined: true });
  });
});

describe("bad tokens from one address", () => {
  const { limit } = config.rateLimit.badInviteTokenPerIp;
  const bad = (address: string) =>
    previewRoute(jsonRequest("GET", "", undefined, address), {
      params: Promise.resolve({ token: "B".repeat(22) }),
    });

  it("end in 429 after the limit, for that address only", async () => {
    for (let i = 0; i < limit; i++) expect((await bad(ip(9))).status).toBe(404);
    const blocked = await bad(ip(9));
    expect(blocked.status).toBe(429);
    expect((await blocked.json()).error.retryAfterMinutes).toBeGreaterThan(0);
    expect((await bad(ip(10))).status).toBe(404);
  });

  it("do not stop a good link, and the pause ends with the window", async () => {
    const url = await invite();
    for (let i = 0; i < limit; i++) {
      await previewInvite(deps, "B".repeat(22), ip(9)).catch(() => undefined);
    }
    await expect(joined(nook, url, ip(9))).rejects.toMatchObject({ code: "RATE_LIMITED" });
    now = new Date(START.getTime() + config.rateLimit.badInviteTokenPerIp.windowSeconds * 1000);
    expect(await joined(nook, url, ip(9))).toMatchObject({ joined: true });
  });

  it("share a looser limit when the address is unknown, so a few do not block everyone", async () => {
    const url = await invite();
    const shared = config.rateLimit.badInviteTokenShared;
    for (let i = 0; i < limit + 2; i++) {
      await previewInvite(deps, "B".repeat(22), UNKNOWN_IP).catch(() => undefined);
    }
    expect(await joined(nook, url, UNKNOWN_IP)).toMatchObject({ joined: true });
    for (let i = 0; i < shared.limit; i++) await recordBadToken(deps, UNKNOWN_IP);
    await expect(previewInvite(deps, tokenOf(url), UNKNOWN_IP)).rejects.toMatchObject({
      code: "RATE_LIMITED",
    });
  });

  it("are not used up by good previews", async () => {
    const url = await invite();
    for (let i = 0; i < limit + 2; i++) await previewInvite(deps, tokenOf(url), ip(8));
  });
});
