import { eq, sql } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { POST as signupRoute } from "@/app/api/auth/signup/route";
import { GET as getGroupRoute } from "@/app/api/groups/[id]/route";
import { GET as listGroupsRoute } from "@/app/api/groups/route";
import { createDb, getDb } from "@/db/client";
import { groupInvites, groupMembers, groups, users } from "@/db/schema";
import { scope, scoped } from "@/db/scope";
import { findInvitePreview } from "@/features/invites/server/repository";
import { testAppDatabaseUrl } from "@/test/env";
import { owner, truncate } from "@/test/owner-db";

const ORIGIN = "http://localhost:3000";
const NOW = new Date("2026-12-18T00:00:00Z");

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

async function makeGroup(name: string, ownerId: string, memberIds: string[] = []) {
  const [group] = await owner.db
    .insert(groups)
    .values({ kind: "friends", name, ownerId })
    .returning({ id: groups.id });
  const groupId = group!.id;
  await owner.db
    .insert(groupMembers)
    .values([
      { groupId, userId: ownerId, role: "owner" },
      ...memberIds.map((userId) => ({ groupId, userId })),
    ]);
  return groupId;
}

const invite = (groupId: string, createdBy: string, values = {}) =>
  owner.db.insert(groupInvites).values({ tokenHash: "hash", groupId, createdBy, ...values });

/** Drizzle wraps the Postgres error; the reason is in its cause. */
const refusedByRls = { cause: { message: expect.stringMatching(/row-level security/) } };

let pim: string;
let nook: string;
let mew: string;
let crew: string;
let family: string;

beforeEach(async () => {
  await truncate("users, rate_limits");
  [pim, nook, mew] = [await makeUser("pim"), await makeUser("nook"), await makeUser("mew")];
  crew = await makeGroup("Weekend crew", mew, [nook]);
  family = await makeGroup("Family", pim);
});

afterAll(async () => {
  await truncate("users, rate_limits");
});

describe("app database role", () => {
  it("cannot get around row level security", async () => {
    const { rows } = await getDb().execute(sql`
      select rolsuper, rolbypassrls,
        exists (select 1 from pg_tables where schemaname = 'public' and tableowner = current_user)
          as owns_tables,
        exists (select 1 from pg_auth_members where member = r.oid) as has_other_roles
      from pg_roles r where rolname = current_user
    `);
    expect(rows).toEqual([
      { rolsuper: false, rolbypassrls: false, owns_tables: false, has_other_roles: false },
    ]);
  });
});

describe("row level security", () => {
  it("returns only the user's rows when a query forgets its WHERE", async () => {
    await invite(crew, mew);
    await scoped(
      getDb(),
      pim,
      async (tx) => {
        expect((await tx.select().from(groups)).map((g) => g.id)).toEqual([family]);
        expect((await tx.select().from(groupMembers)).map((m) => m.groupId)).toEqual([family]);
        expect(await tx.select().from(groupInvites)).toEqual([]);
      },
      NOW,
    );
  });

  it("returns nothing when no user is set", async () => {
    await invite(crew, mew);
    expect(await getDb().select().from(groups)).toEqual([]);
    expect(await getDb().select().from(groupMembers)).toEqual([]);
    expect(await getDb().select().from(groupInvites)).toEqual([]);
  });

  it("does not leave the user on a pooled connection", async () => {
    const { db, pool } = createDb(testAppDatabaseUrl);
    pool.options.max = 1;
    try {
      expect(await scoped(db, pim, (tx) => tx.select().from(groups), NOW)).toHaveLength(1);
      expect(await db.select().from(groups)).toEqual([]);
      const second = await scoped(db, nook, (tx) => tx.select().from(groups), NOW);
      expect(second.map((g) => g.id)).toEqual([crew]);
    } finally {
      await pool.end();
    }
  });

  it("lets a user create a group and become its owner", async () => {
    await scoped(
      getDb(),
      pim,
      async (tx) => {
        const [group] = await tx
          .insert(groups)
          .values({ kind: "friends", name: "New", ownerId: pim })
          .returning({ id: groups.id });
        await tx.insert(groupMembers).values({ groupId: group!.id, userId: pim, role: "owner" });
        expect(await tx.select().from(groups)).toHaveLength(2);
      },
      NOW,
    );
  });

  it.each([
    ["join a group uninvited", () => ({ groupId: crew, userId: pim })],
    ["add someone else", () => ({ groupId: family, userId: nook })],
  ])("does not let a user %s", async (_, values) => {
    await expect(
      scoped(getDb(), pim, (tx) => tx.insert(groupMembers).values(values()), NOW),
    ).rejects.toMatchObject(refusedByRls);
  });

  it("does not let an outsider change or delete a group", async () => {
    await scoped(
      getDb(),
      pim,
      async (tx) => {
        await tx.update(groups).set({ name: "Taken" }).where(eq(groups.id, crew));
        await tx.delete(groups).where(eq(groups.id, crew));
      },
      NOW,
    );
    const [group] = await owner.db.select().from(groups).where(eq(groups.id, crew));
    expect(group?.name).toBe("Weekend crew");
  });

  it("keeps invites to the owner", async () => {
    await expect(
      scoped(
        getDb(),
        nook,
        (tx) => tx.insert(groupInvites).values({ tokenHash: "h", groupId: crew, createdBy: nook }),
        NOW,
      ),
    ).rejects.toMatchObject(refusedByRls);
    await invite(crew, mew);
    expect(await scoped(getDb(), nook, (tx) => tx.select().from(groupInvites), NOW)).toEqual([]);
    expect(await scoped(getDb(), mew, (tx) => tx.select().from(groupInvites), NOW)).toHaveLength(1);
  });
});

/** No `where` on purpose: Postgres then skips the SELECT policy for the new row (review of #9). */
describe("writes that forget their WHERE", () => {
  const asUser = (userId: string, statement: ReturnType<typeof sql>) =>
    scoped(getDb(), userId, (tx) => tx.execute(statement), NOW);
  const memberships = async () =>
    (await owner.db.select().from(groupMembers))
      .map((m) => `${m.groupId} ${m.userId} ${m.role} ${m.leftAt ? "left" : "active"}`)
      .sort();

  it.each([
    ["move into another group", () => sql`update group_members set group_id = ${crew}`],
    ["turn their row into another user", () => sql`update group_members set user_id = ${nook}`],
    ["change a role", () => sql`update group_members set role = 'member'`],
    ["rewrite who owns a group", () => sql`update groups set owner_id = ${pim}`],
    ["archive a group", () => sql`update groups set status = 'archived'`],
  ])("does not let a user %s", async (_, statement) => {
    const before = await memberships();
    await expect(asUser(pim, statement())).rejects.toMatchObject({
      cause: { code: "42501" },
    });
    expect(await memberships()).toEqual(before);
  });

  it("does not let a member take over the group", async () => {
    await expect(
      asUser(nook, sql`update groups set owner_id = ${nook} where id = ${crew}`),
    ).rejects.toMatchObject({ cause: { code: "42501" } });
  });

  it("does not let an owner bring back someone who left", async () => {
    await owner.db.update(groupMembers).set({ leftAt: NOW }).where(eq(groupMembers.userId, nook));
    await expect(asUser(mew, sql`update group_members set left_at = null`)).rejects.toMatchObject({
      cause: { code: "42501" },
    });
  });

  it("does not let an owner change another member's own settings", async () => {
    await expect(
      asUser(mew, sql`update group_members set color = 'group-blue'`),
    ).rejects.toMatchObject({ cause: { code: "42501" } });
  });

  it("still lets a member change their colour and leave", async () => {
    await asUser(nook, sql`update group_members set color = 'group-blue' where user_id = ${nook}`);
    await asUser(nook, sql`update group_members set left_at = now() where user_id = ${nook}`);
    expect(await scoped(getDb(), nook, (tx) => tx.select().from(groups), NOW)).toEqual([]);
  });

  it("only lets the first member be the owner", async () => {
    await expect(
      scoped(
        getDb(),
        pim,
        async (tx) => {
          const [group] = await tx
            .insert(groups)
            .values({ kind: "friends", name: "New", ownerId: pim })
            .returning({ id: groups.id });
          await tx.insert(groupMembers).values({ groupId: group!.id, userId: pim });
        },
        NOW,
      ),
    ).rejects.toMatchObject(refusedByRls);
  });
});

describe("scope", () => {
  // Read as the table owner, so only the condition itself is filtering.
  const invitesFor = (userId: string) =>
    owner.db.select().from(groupInvites).where(scope(userId, NOW).groupInvites);

  it("takes ownership from groups.owner_id, not from the member role", async () => {
    await invite(crew, mew);
    await owner.db.update(groupMembers).set({ role: "member" }).where(eq(groupMembers.userId, mew));
    await owner.db.update(groupMembers).set({ role: "owner" }).where(eq(groupMembers.userId, nook));
    expect(await invitesFor(nook)).toEqual([]);
    expect(await invitesFor(mew)).toHaveLength(1);
  });
});

describe("invite preview", () => {
  it("shows name, inviter and member count without a user", async () => {
    await invite(crew, mew);
    expect(await findInvitePreview(getDb(), "hash", NOW)).toEqual({
      groupName: "Weekend crew",
      inviterNickname: "mew",
      memberCount: 2,
      memberGroupId: null,
    });
  });

  it.each([
    ["expired", { expiresAt: NOW }],
    ["revoked", { revokedAt: NOW }],
    ["used up", { maxUses: 1, usedCount: 1 }],
  ])("shows nothing for an %s link", async (_, values) => {
    await invite(crew, mew, values);
    expect(await findInvitePreview(getDb(), "hash", NOW)).toBeUndefined();
  });
});

describe("group routes", () => {
  async function signIn() {
    const response = await signupRoute(
      new Request(`${ORIGIN}/api/test`, {
        method: "POST",
        headers: { origin: ORIGIN },
        body: JSON.stringify({
          username: "visitor",
          nickname: "Visitor",
          password: "password123",
          timezone: "Asia/Bangkok",
        }),
      }),
    );
    const [user] = await owner.db.select().from(users).where(eq(users.username, "visitor"));
    return { id: user!.id, cookie: response.headers.get("set-cookie")!.split(";")[0]! };
  }

  const request = (cookie?: string) =>
    new Request(`${ORIGIN}/api/test`, { headers: cookie ? { cookie } : {} });
  const get = async (id: string, cookie?: string) => {
    const response = await getGroupRoute(request(cookie), { params: Promise.resolve({ id }) });
    return { status: response.status, body: (await response.json()) as unknown };
  };

  it("answers 404 for someone else's group, exactly like a random id", async () => {
    const { cookie } = await signIn();
    const notMine = await get(crew, cookie);
    expect(notMine.status).toBe(404);
    expect(await get("01900000-0000-7000-8000-000000000000", cookie)).toEqual(notMine);
    expect(await get("not-an-id", cookie)).toEqual(notMine);
  });

  it("drops a group from the list after leaving it", async () => {
    const { id, cookie } = await signIn();
    await owner.db.insert(groupMembers).values({ groupId: crew, userId: id });
    expect(await get(crew, cookie)).toMatchObject({
      status: 200,
      body: { group: { name: "Weekend crew", memberCount: 3 } },
    });

    await owner.db.update(groupMembers).set({ leftAt: NOW }).where(eq(groupMembers.userId, id));
    const list = await listGroupsRoute(request(cookie));
    expect(await list.json()).toEqual({ groups: [], nextCursor: null });
    expect((await get(crew, cookie)).status).toBe(404);
  });

  it("needs a session", async () => {
    expect((await get(crew)).status).toBe(401);
  });
});
