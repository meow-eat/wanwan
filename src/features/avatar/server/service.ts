import "server-only";

import { randomUUID } from "node:crypto";

import { config } from "@/config";
import { type Db, getDb } from "@/db/client";
import { scoped } from "@/db/scope";
import { type Clock, systemClock } from "@/domain/clock";
import { takeAttempt } from "@/features/auth/server/limits";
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
  await deps.storage.put(fullKey(base), image.full);
  await deps.storage.put(thumbKey(base), image.thumb);
  let previous: string | null;
  try {
    previous = await deps.db.transaction((tx) =>
      repo.swapAvatarPath(tx, userId, base, deps.clock.now()),
    );
  } catch (error) {
    await deleteFiles(deps, base);
    throw error;
  }
  await deleteFiles(deps, previous);
  return { avatarPath: base };
}

export async function removeAvatar(deps: AvatarDeps, userId: string) {
  const previous = await deps.db.transaction((tx) =>
    repo.swapAvatarPath(tx, userId, null, deps.clock.now()),
  );
  await deleteFiles(deps, previous);
}

/** Not allowed and not there look the same, so ids cannot be probed. */
export async function readAvatar(
  deps: AvatarDeps,
  viewerId: string,
  targetId: string,
  size: AvatarSize,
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
  const data = base
    ? await deps.storage.get(size === "full" ? fullKey(base) : thumbKey(base))
    : null;
  if (!data) throw new AppError("NOT_FOUND");
  return data;
}
