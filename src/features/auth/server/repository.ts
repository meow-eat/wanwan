import "server-only";

import { and, eq, inArray, ne, sql } from "drizzle-orm";

import type { Db } from "@/db/client";
import { rateLimits, sessions, users } from "@/db/schema";

export async function findUserByUsername(db: Db, username: string) {
  const [user] = await db.select().from(users).where(eq(users.username, username)).limit(1);
  return user;
}

export async function takenUsernames(db: Db, candidates: string[]): Promise<Set<string>> {
  const rows = await db
    .select({ username: users.username })
    .from(users)
    .where(inArray(users.username, candidates));
  return new Set(rows.map((r) => r.username));
}

/** Returns undefined when the username was taken in the meantime. */
export async function insertUser(db: Db, values: typeof users.$inferInsert) {
  const [user] = await db
    .insert(users)
    .values(values)
    .onConflictDoNothing({ target: users.username })
    .returning({ id: users.id });
  return user;
}

export async function updateCredentials(
  db: Db,
  userId: string,
  values: { passwordHash?: string; recoveryCodeHash?: string },
  now: Date,
) {
  await db
    .update(users)
    .set({ ...values, updatedAt: now })
    .where(eq(users.id, userId));
}

/** Replaces the code only if it is still the one that was verified, so it works exactly once. */
export async function consumeRecoveryCode(
  db: Db,
  userId: string,
  usedHash: string,
  values: { passwordHash: string; recoveryCodeHash: string },
  now: Date,
): Promise<boolean> {
  const rows = await db
    .update(users)
    .set({ ...values, updatedAt: now })
    .where(and(eq(users.id, userId), eq(users.recoveryCodeHash, usedHash)))
    .returning({ id: users.id });
  return rows.length === 1;
}

export async function insertSession(db: Db, values: typeof sessions.$inferInsert) {
  await db.insert(sessions).values(values);
}

export async function findSession(db: Db, id: string) {
  const [row] = await db
    .select({
      expiresAt: sessions.expiresAt,
      lastUsedAt: sessions.lastUsedAt,
      user: {
        id: users.id,
        username: users.username,
        nickname: users.nickname,
        avatarPath: users.avatarPath,
        timezone: users.timezone,
        timezoneAuto: users.timezoneAuto,
        hideByDefault: users.hideByDefault,
      },
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(eq(sessions.id, id))
    .limit(1);
  return row;
}

export async function touchSession(db: Db, id: string, lastUsedAt: Date, expiresAt: Date) {
  await db.update(sessions).set({ lastUsedAt, expiresAt }).where(eq(sessions.id, id));
}

export async function deleteSession(db: Db, id: string) {
  await db.delete(sessions).where(eq(sessions.id, id));
}

export async function deleteUserSessions(db: Db, userId: string, exceptId?: string) {
  await db
    .delete(sessions)
    .where(and(eq(sessions.userId, userId), exceptId ? ne(sessions.id, exceptId) : undefined));
}

/** Counts one attempt atomically, so parallel guesses cannot slip past the limit. */
export async function countAttempt(db: Db, key: string, windowSeconds: number, now: Date) {
  const nowSql = sql`${now.toISOString()}::timestamptz`;
  const expired = sql`${rateLimits.windowStart} <= ${nowSql} - make_interval(secs => ${windowSeconds})`;
  const [row] = await db
    .insert(rateLimits)
    .values({ key, count: 1, windowStart: now })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${expired} then 1 else ${rateLimits.count} + 1 end`,
        windowStart: sql`case when ${expired} then ${nowSql} else ${rateLimits.windowStart} end`,
      },
    })
    .returning();
  if (!row) throw new Error("Rate limit upsert returned nothing");
  return row;
}

/** Reads without counting: the join limit counts only failures, so a look must not use it up. */
export async function findAttempt(db: Db, key: string) {
  const [row] = await db.select().from(rateLimits).where(eq(rateLimits.key, key));
  return row;
}

export async function restartWindow(db: Db, key: string, now: Date) {
  await db.update(rateLimits).set({ windowStart: now }).where(eq(rateLimits.key, key));
}

export async function refundAttempt(db: Db, key: string) {
  await db
    .update(rateLimits)
    .set({ count: sql`greatest(${rateLimits.count} - 1, 0)` })
    .where(eq(rateLimits.key, key));
}

export async function clearAttempts(db: Db, key: string) {
  await db.delete(rateLimits).where(eq(rateLimits.key, key));
}
