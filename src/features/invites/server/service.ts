import "server-only";

import { randomBytes } from "node:crypto";

import { config } from "@/config";
import type { Db } from "@/db/client";
import { scoped } from "@/db/scope";
import type { Clock } from "@/domain/clock";
import { addDays, addHours } from "@/domain/days";
import { sha256Hex } from "@/features/auth/server/secrets";
import { assertWritable, getGroup } from "@/features/groups/server/service";
import { env } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { routes } from "@/routes";

import { type CreateInviteInput, inviteTokenSchema } from "../schema";
import { assertNotBlocked, recordBadToken } from "./limits";
import * as repo from "./repository";

type Deps = { db: Db; clock: Clock };

/** Owners only. A member who is not the owner gets 403, someone outside the group 404. */
async function requireOwnedGroup(db: Db, userId: string, groupId: string, now: Date) {
  const group = await getGroup(db, userId, groupId, now);
  assertWritable(group);
  if (group.role !== "owner") throw new AppError("NOT_OWNER");
  return group;
}

async function requireOwnedFriendsGroup(db: Db, userId: string, groupId: string, now: Date) {
  const group = await requireOwnedGroup(db, userId, groupId, now);
  if (group.kind !== "friends") throw new AppError("NOT_FOUND");
  return group;
}

/** A duo link is single use and short; it only exists while nobody has joined the duo yet. */
function termsFor(group: { kind: string; memberCount: number }, days: number, now: Date) {
  if (group.kind !== "duo") return { expiresAt: addDays(now, days), maxUses: null };
  if (group.memberCount !== 1) throw new AppError("NOT_FOUND");
  return { expiresAt: addHours(now, config.duo.inviteHours), maxUses: 1 };
}

/** The full URL exists only in this response; the database keeps the hash. */
export async function createInvite(
  { db, clock }: Deps,
  userId: string,
  groupId: string,
  input: CreateInviteInput,
) {
  const now = clock.now();
  const group = await requireOwnedGroup(db, userId, groupId, now);
  const terms = termsFor(group, input.expiresInDays, now);
  const token = randomBytes(config.invite.tokenBytes).toString("base64url");
  const invite = await scoped(
    db,
    userId,
    async (tx) => {
      // One personal link at a time: a new one replaces the old.
      if (group.kind === "duo") await repo.revokeAllInvites(tx, groupId, now);
      return repo.insertInvite(tx, {
        tokenHash: sha256Hex(token),
        groupId,
        createdBy: userId,
        ...terms,
      });
    },
    now,
  );
  const url = new URL(routes.join(token), env().APP_URL).toString();
  return { id: invite.id, url, expiresAt: invite.expiresAt };
}

export async function listInvites({ db, clock }: Deps, userId: string, groupId: string) {
  await requireOwnedFriendsGroup(db, userId, groupId, clock.now());
  const now = clock.now();
  return scoped(
    db,
    userId,
    (tx, visible) => repo.selectActiveInvites(tx, visible, groupId, now),
    now,
  );
}

export async function revokeInvite({ db, clock }: Deps, userId: string, inviteId: string) {
  const now = clock.now();
  const revoked = await scoped(
    db,
    userId,
    (tx, visible) => repo.revokeInvite(tx, visible, inviteId, now),
    now,
  );
  if (!revoked) throw new AppError("NOT_FOUND");
}

async function unavailable(deps: Deps, ip: string): Promise<never> {
  await recordBadToken(deps, ip);
  throw new AppError("INVITE_UNAVAILABLE");
}

export async function previewInvite(deps: Deps, token: string, ip: string, userId?: string) {
  await assertNotBlocked(deps, ip);
  if (!inviteTokenSchema.safeParse(token).success) return unavailable(deps, ip);
  const tokenHash = sha256Hex(token);
  const now = deps.clock.now();
  const preview = userId
    ? await scoped(deps.db, userId, (tx) => repo.findInvitePreview(tx, tokenHash, now), now)
    : await repo.findInvitePreview(deps.db, tokenHash, now);
  if (!preview) return unavailable(deps, ip);
  return { ...preview, isFull: preview.memberCount >= config.group.maxMembers };
}

export async function joinGroup(deps: Deps, userId: string, token: string, ip: string) {
  await assertNotBlocked(deps, ip);
  if (!inviteTokenSchema.safeParse(token).success) return unavailable(deps, ip);
  const tokenHash = sha256Hex(token);
  const now = deps.clock.now();
  const result = await scoped(deps.db, userId, (tx) => repo.joinByInvite(tx, tokenHash, now), now);
  switch (result.outcome) {
    case "unavailable":
      return unavailable(deps, ip);
    case "inviter_limit":
      // Looks like an unusable link, but it is not a wrong guess, so it is not counted as one.
      throw new AppError("INVITE_UNAVAILABLE");
    case "has_person":
      throw new AppError("HAS_PERSON");
    case "own_link":
      throw new AppError("OWN_LINK");
    case "full":
      throw new AppError("GROUP_FULL");
    case "group_limit":
      throw new AppError("GROUP_LIMIT");
    default:
      if (!result.groupId) throw new Error("Join succeeded without a group");
      return { groupId: result.groupId, joined: result.outcome === "joined" };
  }
}
