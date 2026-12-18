import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { POST as signupRoute } from "@/app/api/auth/signup/route";
import { PATCH as patchRoute } from "@/app/api/groups/[id]/route";
import { POST as createRoute } from "@/app/api/groups/route";
import { config } from "@/config";
import { getDb } from "@/db/client";
import { groupMembers, groups, users } from "@/db/schema";
import { scoped } from "@/db/scope";
import { owner, truncate } from "@/test/owner-db";

import { createGroup, getGroup, listGroups } from "./service";

const ORIGIN = "http://localhost:3000";
const { maxPerUser } = config.group;

type Account = { id: string; cookie: string };

async function signUp(username: string): Promise<Account> {
  const response = await signupRoute(
    request("POST", "", {
      username,
      nickname: username,
      password: "password123",
      timezone: "Asia/Bangkok",
    }),
  );
  const cookie = response.headers.get("set-cookie")!.split(";")[0]!;
  const [user] = await owner.db.select().from(users).where(eq(users.username, username));
  return { id: user!.id, cookie };
}

function request(method: string, cookie: string, body: unknown) {
  return new Request(`${ORIGIN}/api/test`, {
    method,
    headers: { origin: ORIGIN, ...(cookie ? { cookie } : {}) },
    body: JSON.stringify(body),
  });
}

const create = async (cookie: string, body: unknown) => {
  const response = await createRoute(request("POST", cookie, body));
  return { status: response.status, body: await response.json() };
};

const patch = async (id: string, cookie: string, body: unknown) => {
  const response = await patchRoute(request("PATCH", cookie, body), {
    params: Promise.resolve({ id }),
  });
  return { status: response.status, body: await response.json() };
};

const make = (userId: string, name = "Crew") =>
  createGroup(getDb(), userId, { name, color: "group-blue" });

let pim: Account;
let nook: Account;

beforeEach(async () => {
  await truncate("users, rate_limits");
  pim = await signUp("pim");
  nook = await signUp("nook");
});

afterAll(async () => {
  await truncate("users, rate_limits");
});

describe("creating a group", () => {
  it("makes the creator the owner and lists it", async () => {
    const { status, body } = await create(pim.cookie, { name: "  แก๊งวันหยุด " });
    expect(status).toBe(201);
    const group = await getGroup(getDb(), pim.id, body.group.id);
    expect(group).toMatchObject({
      name: "แก๊งวันหยุด",
      kind: "friends",
      role: "owner",
      color: "group-duo",
      memberCount: 1,
    });
    expect((await listGroups(getDb(), pim.id)).groups.map((g) => g.id)).toEqual([group.id]);
    expect((await listGroups(getDb(), nook.id)).groups).toEqual([]);
  });

  it.each([
    ["an empty name", "   ", "required"],
    ["a name over 40 characters", "ก".repeat(41), "groupNameLong"],
  ])("rejects %s with a field error", async (_, name, message) => {
    expect(await create(pim.cookie, { name })).toMatchObject({
      status: 400,
      body: { error: { code: "VALIDATION", fields: { name: message } } },
    });
  });

  it(`stops at ${maxPerUser} groups and creates nothing`, async () => {
    for (let i = 0; i < maxPerUser; i++) await make(pim.id);
    expect(await create(pim.cookie, { name: "One too many" })).toMatchObject({
      status: 409,
      body: { error: { code: "GROUP_LIMIT" } },
    });
    expect(await owner.db.$count(groups)).toBe(maxPerUser);
  });

  it("lets only one of two parallel requests take the last place", async () => {
    for (let i = 0; i < maxPerUser - 1; i++) await make(pim.id);
    const results = await Promise.allSettled([make(pim.id), make(pim.id)]);
    expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(await owner.db.$count(groups)).toBe(maxPerUser);
  });

  it("does not count groups that were left or archived", async () => {
    for (let i = 0; i < maxPerUser; i++) await make(pim.id);
    const [first, second] = await owner.db.select().from(groups).orderBy(groups.id);
    await owner.db.update(groups).set({ status: "archived" }).where(eq(groups.id, first!.id));
    await owner.db
      .update(groupMembers)
      .set({ leftAt: new Date() })
      .where(eq(groupMembers.groupId, second!.id));
    await expect(make(pim.id)).resolves.toBeDefined();
  });
});

describe("listing", () => {
  it("leaves out archived groups, so the newest of 20 active ones still shows", async () => {
    const first = await make(pim.id, "Old");
    await owner.db.update(groups).set({ status: "archived" }).where(eq(groups.id, first.id));
    for (let i = 0; i < maxPerUser; i++) await make(pim.id);
    const list = await listGroups(getDb(), pim.id);
    expect(list.groups).toHaveLength(maxPerUser);
    expect(list.groups.map((g) => g.id)).not.toContain(first.id);
    expect(list.nextCursor).toBeNull();
  });

  it("previews members and pages with a cursor", async () => {
    const { id } = await make(pim.id);
    await owner.db.insert(groupMembers).values({ groupId: id, userId: nook.id });
    const list = await listGroups(getDb(), nook.id);
    expect(list).toMatchObject({
      nextCursor: null,
      groups: [{ memberCount: 2, preview: [{ nickname: "pim" }, { nickname: "nook" }] }],
    });
    expect((await listGroups(getDb(), nook.id, id)).groups).toEqual([]);
  });
});

describe("changing a group", () => {
  let groupId: string;

  beforeEach(async () => {
    groupId = (await make(pim.id)).id;
    await owner.db.insert(groupMembers).values({ groupId, userId: nook.id });
  });

  it("lets the owner rename it and moves updatedAt", async () => {
    const before = await getGroup(getDb(), pim.id, groupId);
    const { status, body } = await patch(groupId, pim.cookie, { name: "Renamed" });
    expect(status).toBe(200);
    expect(body.group.name).toBe("Renamed");
    expect(new Date(body.group.updatedAt).getTime()).toBeGreaterThan(before.updatedAt.getTime());
  });

  it("does not let a member rename it", async () => {
    expect(await patch(groupId, nook.cookie, { name: "Mine now" })).toMatchObject({
      status: 403,
      body: { error: { code: "NOT_OWNER" } },
    });
    expect((await getGroup(getDb(), pim.id, groupId)).name).toBe("Crew");
  });

  it("does not let the database rename it for a member either", async () => {
    await expect(
      scoped(getDb(), nook.id, (tx) => tx.update(groups).set({ name: "Mine now" })),
    ).rejects.toMatchObject({ cause: { code: "42501" } });
    await scoped(getDb(), pim.id, (tx) => tx.update(groups).set({ name: "Still mine" }));
    expect((await getGroup(getDb(), pim.id, groupId)).name).toBe("Still mine");
  });

  it("takes the owner from groups.owner_id, not from the member role", async () => {
    await owner.db
      .update(groupMembers)
      .set({ role: "member" })
      .where(eq(groupMembers.userId, pim.id));
    await owner.db
      .update(groupMembers)
      .set({ role: "owner" })
      .where(eq(groupMembers.userId, nook.id));
    expect((await patch(groupId, nook.cookie, { name: "x" })).status).toBe(403);
    const group = await getGroup(getDb(), pim.id, groupId);
    expect(group.role).toBe("owner");
    expect(group.members.map((m) => m.role)).toEqual(["owner", "member"]);
  });

  it("keeps each member's colour separate", async () => {
    await patch(groupId, nook.cookie, { color: "group-green" });
    expect((await getGroup(getDb(), nook.id, groupId)).color).toBe("group-green");
    expect((await getGroup(getDb(), pim.id, groupId)).color).toBe("group-blue");
  });

  it("answers 404 to an outsider", async () => {
    const outsider = await signUp("mew");
    expect((await patch(groupId, outsider.cookie, { name: "x" })).status).toBe(404);
  });

  it("rejects an unknown colour and an empty change", async () => {
    expect((await patch(groupId, pim.cookie, { color: "red" })).status).toBe(400);
    expect((await patch(groupId, pim.cookie, {})).status).toBe(400);
  });
});
