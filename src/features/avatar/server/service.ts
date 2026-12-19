import "server-only";

import { randomUUID } from "node:crypto";

import { config } from "@/config";
import { type Db, getDb } from "@/db/client";
import { scoped } from "@/db/scope";
import { avatarVersion } from "@/domain/avatar-version";
import { type Clock, systemClock } from "@/domain/clock";
import { takeAttempt } from "@/features/auth/server/limits";
import { sha256Hex } from "@/features/auth/server/secrets";
import { AppError } from "@/lib/errors";
import { processPhoto } from "@/lib/images";
import { logger } from "@/lib/logger";
import { type Storage, storage } from "@/lib/storage";
import { isUuid } from "@/lib/uuid";

import { avatarBase, fullKey, thumbKey } from "./keys";
import * as repo from "./repository";

export type AvatarDeps = { db: Db; clock: Clock; storage: Storage };

export const avatarDeps = (): AvatarDeps => ({
  db: getDb(),
  clock: systemClock,
  storage: storage(),
});

export type AvatarSize = "thumb" | "full";

/** Counted before the file is read, so a refused upload costs the server nothing. */
export function takeUploadAttempt(deps: AvatarDeps, userId: string) {
  return takeAttempt(deps, `upload:${userId}`, config.photo.uploadLimit);
}

async function deleteFiles(deps: AvatarDeps, base: string | null) {
  if (!base) return;
  // The row already points elsewhere, so a file that stays behind is only wasted space.
  await Promise.all([
    deps.storage.delete(fullKey(base)),
    deps.storage.delete(thumbKey(base)),
  ]).catch((error: unknown) => logger.warn({ msg: "Could not delete old avatar", error }));
}

export async function replaceAvatar(deps: AvatarDeps, userId: string, input: Buffer) {
  const image = await processPhoto(input);
  const base = avatarBase(userId, randomUUID());
  let previous: string | null;
  try {
    await deps.storage.put(fullKey(base), image.full);
    await deps.storage.put(thumbKey(base), image.thumb);
    previous = await deps.db.transaction((tx) =>
      repo.swapAvatarPath(tx, userId, base, deps.clock.now()),
    );
  } catch (error) {
    // A full disk or a failed write must not leave half a photo that no row points to.
    await deleteFiles(deps, base);
    throw error;
  }
  await deleteFiles(deps, previous);
  return { avatarVersion: avatarVersion(base) };
}

export async function removeAvatar(deps: AvatarDeps, userId: string) {
  const previous = await deps.db.transaction((tx) =>
    repo.swapAvatarPath(tx, userId, null, deps.clock.now()),
  );
  await deleteFiles(deps, previous);
}

/**
 * Not allowed and not there look the same, so ids cannot be probed. The browser keeps a copy but
 * asks again each time (`etag`), so someone who is removed from a group stops seeing the photo.
 */
export async function readAvatar(
  deps: AvatarDeps,
  viewerId: string,
  targetId: string,
  size: AvatarSize,
  knownEtag?: string | null,
) {
  if (!isUuid(targetId)) throw new AppError("NOT_FOUND");
  const base = await scoped(
    deps.db,
    viewerId,
    async (tx, visible) =>
      (await repo.canSeeUser(tx, visible, viewerId, targetId))
        ? repo.selectAvatarPath(tx, targetId)
        : null,
    deps.clock.now(),
  );
  if (!base) throw new AppError("NOT_FOUND");
  // Hashed so the response does not show where the file lives.
  const etag = `"${sha256Hex(`${base}:${size}`)}"`;
  if (knownEtag === etag) return { etag, data: null };
  const data = await deps.storage.get(size === "full" ? fullKey(base) : thumbKey(base));
  if (!data) throw new AppError("NOT_FOUND");
  return { etag, data };
}
