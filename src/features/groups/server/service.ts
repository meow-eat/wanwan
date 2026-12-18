import "server-only";

import { z } from "zod";

import { config } from "@/config";
import type { Db } from "@/db/client";
import { assertUpdated } from "@/db/optimistic";
import { type Scope, scoped, type Tx } from "@/db/scope";
import { addDays } from "@/domain/days";
import { type GroupColor, groupColors, type MemberRole } from "@/domain/enums";
import { AppError } from "@/lib/errors";

import type { CreateGroupInput, UpdateGroupInput } from "../schema";
import * as repo from "./repository";

const isUuid = (value: string) => z.uuid().safeParse(value).success;

/** `groups.owner_id` is what decides, here as in the database policies. */
const roleOf = (userId: string, ownerId: string): MemberRole =>
  userId === ownerId ? "owner" : "member";

const asColor = (value: string | null): GroupColor =>
  groupColors.find((color) => color === value) ?? groupColors[0];

/** `selectGroup` returns undefined when there is no row; callers check that first. */
type GroupRow = NonNullable<Awaited<ReturnType<typeof repo.selectGroup>>>;
type MemberRow = Awaited<ReturnType<typeof repo.selectMembers>>[number];

/** The shape both the list and the detail return: the viewer's role and colour, no `ownerId`. */
function toGroupView({ ownerId, ...group }: GroupRow, userId: string) {
  return { ...group, role: roleOf(userId, ownerId), color: asColor(group.color) };
}

/** An archive is read-only for everyone. */
export function assertWritable(group: { status: string }) {
  if (group.status === "archived") throw new AppError("GROUP_ARCHIVED");
}

export async function listGroups(db: Db, userId: string, now: Date, cursor?: string) {
  const after = cursor && isUuid(cursor) ? cursor : undefined;
  const { pageSize, avatarPreview } = config.group;
  return scoped(
    db,
    userId,
    async (tx, visible) => {
      const rows = await repo.selectGroups(tx, visible, userId, { after, limit: pageSize + 1 });
      const page = rows.slice(0, pageSize);
      const ids = page.map((group) => group.id);
      const members = ids.length ? await repo.selectMembers(tx, visible, ids) : [];
      const membersByGroup = new Map<string, MemberRow[]>();
      for (const member of members) {
        const inGroup = membersByGroup.get(member.groupId) ?? [];
        inGroup.push(member);
        membersByGroup.set(member.groupId, inGroup);
      }
      return {
        groups: page.map((row) => {
          const inGroup = membersByGroup.get(row.id) ?? [];
          return {
            ...toGroupView(row, userId),
            memberCount: inGroup.length,
            preview: inGroup
              .slice(0, avatarPreview)
              .map(({ userId, nickname }) => ({ userId, nickname })),
          };
        }),
        nextCursor: rows.length > pageSize ? (ids.at(-1) ?? null) : null,
      };
    },
    now,
  );
}

/** Not yours and not there look the same, so ids cannot be probed. */
async function loadGroup(tx: Tx, visible: Scope, userId: string, groupId: string) {
  const row = await repo.selectGroup(tx, visible, userId, groupId);
  if (!row) throw new AppError("NOT_FOUND");
  const members = (await repo.selectMembers(tx, visible, [groupId])).map((member) => ({
    userId: member.userId,
    nickname: member.nickname,
    role: roleOf(member.userId, row.ownerId),
  }));
  return { ...toGroupView(row, userId), members, memberCount: members.length };
}

export async function getGroup(db: Db, userId: string, groupId: string, now: Date) {
  if (!isUuid(groupId)) throw new AppError("NOT_FOUND");
  return scoped(db, userId, (tx, visible) => loadGroup(tx, visible, userId, groupId), now);
}

export async function createGroup(db: Db, userId: string, input: CreateGroupInput, now: Date) {
  return scoped(
    db,
    userId,
    async (tx) => {
      await repo.lockUser(tx, userId);
      if ((await repo.countActiveGroups(tx, userId)) >= config.group.maxPerUser) {
        throw new AppError("GROUP_LIMIT");
      }
      const group = await repo.insertGroup(tx, {
        kind: "friends",
        name: input.name,
        ownerId: userId,
      });
      await repo.insertMember(tx, {
        groupId: group.id,
        userId,
        role: "owner",
        color: input.color,
      });
      return group;
    },
    now,
  );
}

/** The name belongs to the group and only its owner changes it; the colour is each member's own.
 * Only a name that differs from the saved one is written, so a colour-only save from a form that
 * always sends the name cannot clash with someone else's rename. */
export async function updateGroup(
  db: Db,
  userId: string,
  groupId: string,
  input: UpdateGroupInput,
  now: Date,
) {
  if (!isUuid(groupId)) throw new AppError("NOT_FOUND");
  return scoped(
    db,
    userId,
    async (tx, visible) => {
      const group = await loadGroup(tx, visible, userId, groupId);
      assertWritable(group);
      if (input.name !== undefined && input.name !== group.name) {
        if (group.role !== "owner") throw new AppError("NOT_OWNER");
        // The schema already demands it with a name; this keeps direct callers honest.
        if (!input.updatedAt)
          throw new AppError("VALIDATION", { fields: { updatedAt: "required" } });
        assertUpdated(await repo.updateGroupName(tx, groupId, input.name, input.updatedAt, now));
      }
      if (input.color) await repo.updateMemberColor(tx, groupId, userId, input.color);
      return loadGroup(tx, visible, userId, groupId);
    },
    now,
  );
}

const purgeDeadline = (now: Date) => addDays(now, config.group.archiveDays);

/** Anyone in the group may leave; an owner who leaves hands it on, the last one out archives it. */
export async function leaveGroup(db: Db, userId: string, groupId: string, now: Date) {
  if (!isUuid(groupId)) throw new AppError("NOT_FOUND");
  return scoped(
    db,
    userId,
    async (tx, visible) => {
      assertWritable(await loadGroup(tx, visible, userId, groupId));
      const outcome = await repo.leaveGroup(tx, groupId, now, purgeDeadline(now));
      // Someone else changed the group between the read and the call, so it is gone for this user.
      if (!outcome) throw new AppError("NOT_FOUND");
      return { archived: outcome === "archived" };
    },
    now,
  );
}

/** Owner only. Everyone in it is flagged `left_with_group`, which is how a restore finds them. */
export async function deleteGroup(db: Db, userId: string, groupId: string, now: Date) {
  if (!isUuid(groupId)) throw new AppError("NOT_FOUND");
  return scoped(
    db,
    userId,
    async (tx, visible) => {
      const group = await loadGroup(tx, visible, userId, groupId);
      assertWritable(group);
      if (group.role !== "owner") throw new AppError("NOT_OWNER");
      const purgeAfter = purgeDeadline(now);
      if (!(await repo.archiveGroup(tx, groupId, now, purgeAfter))) throw new AppError("NOT_FOUND");
      return { purgeAfter };
    },
    now,
  );
}

/** Owner only, until `purge_after`. Members already in 20 groups stay out; `skipped` counts them. */
export async function restoreGroup(db: Db, userId: string, groupId: string, now: Date) {
  if (!isUuid(groupId)) throw new AppError("NOT_FOUND");
  return scoped(
    db,
    userId,
    async (tx, visible) => {
      const group = await loadGroup(tx, visible, userId, groupId);
      if (group.status !== "archived") throw new AppError("NOT_FOUND");
      if (group.role !== "owner") throw new AppError("NOT_OWNER");
      const { outcome, skipped } = await repo.restoreGroup(
        tx,
        groupId,
        now,
        config.group.maxPerUser,
      );
      if (outcome === "limit") throw new AppError("GROUP_LIMIT");
      if (outcome !== "restored") throw new AppError("NOT_FOUND");
      return { group: await loadGroup(tx, visible, userId, groupId), skipped };
    },
    now,
  );
}

/** Archives the user may still open or, as owner, restore. */
export async function listArchivedGroups(db: Db, userId: string, now: Date) {
  return scoped(
    db,
    userId,
    async (tx, visible) => {
      const rows = await repo.selectArchivedGroups(tx, visible, userId);
      return rows.map((row) => toGroupView(row, userId));
    },
    now,
  );
}
