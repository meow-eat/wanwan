import { and, eq, isNull } from "drizzle-orm";

import { groupMembers, groups, users } from "@/db/schema";

import { owner, truncate } from "./owner-db";

export const MARCH_1 = new Date("2027-03-01T10:00:00Z");
export const minutes = (from: Date, n: number) => new Date(from.getTime() + n * 60_000);
export const days = (from: Date, n: number) => minutes(from, n * 24 * 60);

export async function makeUser(username: string) {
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

export async function makeGroup(name: string, [ownerId, ...others]: string[]) {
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

export const memberRows = (groupId: string) =>
  owner.db.select().from(groupMembers).where(eq(groupMembers.groupId, groupId));

export const groupRow = async (groupId: string) =>
  (await owner.db.select().from(groups).where(eq(groups.id, groupId)))[0]!;

export const currentOwners = (groupId: string) =>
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

export async function seedCrew() {
  await truncate("users, rate_limits");
  const [pim, nook, mew] = [await makeUser("pim"), await makeUser("nook"), await makeUser("mew")];
  return { pim, nook, mew, crew: await makeGroup("Weekend crew", [pim, nook, mew]) };
}

export const clearCrew = () => truncate("users, rate_limits");

/** A duo of two people, both in it from the start (what accepting a personal link leaves). */
export async function makeDuo([first, second]: [string, string]) {
  const [group] = await owner.db
    .insert(groups)
    .values({ kind: "duo", name: "Us", ownerId: first })
    .returning({ id: groups.id });
  const groupId = group!.id;
  await owner.db.insert(groupMembers).values([
    { groupId, userId: first, role: "owner" },
    { groupId, userId: second },
  ]);
  return groupId;
}
