import "server-only";

import { config } from "@/config";
import { isExpired, needsTouch, sessionExpiry } from "@/domain/session";
import { avatarVersionOf } from "@/features/avatar/server/keys";

import type { AuthDeps } from "./deps";
import { deleteSession, findSession, insertSession, touchSession } from "./repository";
import { newSessionToken, sessionIdFor, signToken, unsignToken } from "./secrets";

export async function createSession(deps: AuthDeps, userId: string, userAgent: string | null) {
  const token = newSessionToken();
  const now = deps.clock.now();
  await insertSession(deps.db, {
    id: sessionIdFor(token),
    userId,
    expiresAt: sessionExpiry(now, config.session.ttlDays),
    lastUsedAt: now,
    userAgent: userAgent?.slice(0, config.session.userAgentMaxLength),
  });
  return signToken(token, deps.sessionSecret);
}

export async function resolveSession(deps: AuthDeps, cookieValue: string | undefined) {
  const token = cookieValue ? unsignToken(cookieValue, deps.sessionSecret) : null;
  if (!token) return null;

  const sessionId = sessionIdFor(token);
  const session = await findSession(deps.db, sessionId);
  if (!session) return null;

  const now = deps.clock.now();
  if (isExpired(session.expiresAt, now)) {
    await deleteSession(deps.db, sessionId);
    return null;
  }
  if (needsTouch(session.lastUsedAt, now, config.session.touchAfterHours)) {
    await touchSession(deps.db, sessionId, now, sessionExpiry(now, config.session.ttlDays));
  }
  const { avatarPath, ...user } = session.user;
  return { sessionId, user: { ...user, avatarVersion: avatarVersionOf(avatarPath) } };
}

export type CurrentSession = NonNullable<Awaited<ReturnType<typeof resolveSession>>>;
