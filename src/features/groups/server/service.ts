import "server-only";

import { config } from "@/config";
import type { Db } from "@/db/client";
import { assertUpdated } from "@/db/optimistic";
import { type Scope, scoped, type Tx } from "@/db/scope";
import { addDays } from "@/domain/days";
import { type GroupColor, groupColors, type MemberRole } from "@/domain/enums";
import { avatarVersionOf } from "@/features/avatar/server/keys";
import { AppError } from "@/lib/errors";
import { isUuid } from "@/lib/uuid";

import { type CreateGroupInput, unpairSchema, type UpdateGroupInput } from "../schema";
import * as repo from "./repository";

const roleOf = (userId: string, ownerId: string): MemberRole =>
  userId === ownerId ? "owner" : "member";

const asColor = (value: string | null): GroupColor =>
  groupColors.find((color) => color === value) ?? groupColors[0];

type GroupRow = NonNullable<Awaited<ReturnType<typeof repo.selectGroup>>>;
type MemberRow = Awaited<ReturnType<typeof repo.selectMembers>>[number];

function toGroupView({ ownerId, ...group }: GroupRow, userId: string) {
  return { ...group, role: roleOf(userId, ownerId), color: asColor(group.color) };
}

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
            preview: inGroup.slice(0, avatarPreview).map(({ userId, nickname, avatarPath }) => ({
              userId,
              nickname,
              avatarVersion: avatarVersionOf(avatarPath),
            })),
          };
        }),
        nextCursor: rows.length > pageSize ? (ids.at(-1) ?? null) : null,
      };
    },
    now,
  );
}

async function loadGroup(tx: Tx, visible: Scope, userId: string, groupId: string) {
  const row = await repo.selectGroup(tx, visible, userId, groupId);
  if (!row) throw new AppError("NOT_FOUND");
  const members = (await repo.selectMembers(tx, visible, [groupId])).map((member) => ({
    userId: member.userId,
    nickname: member.nickname,
    avatarVersion: avatarVersionOf(member.avatarPath),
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

async function renameGroup(
  tx: Tx,
  group: { id: string; kind: string; name: string; role: string },
  name: string,
  input: UpdateGroupInput,
  now: Date,
) {
  // A duo has no name of its own to show: each person sees the other by name.
  if (group.kind === "duo") throw new AppError("VALIDATION", { fields: { name: "invalid" } });
  if (name === group.name) return;
  if (group.role !== "owner") throw new AppError("NOT_OWNER");
  if (!input.updatedAt) throw new AppError("VALIDATION", { fields: { updatedAt: "required" } });
  assertUpdated(await repo.updateGroupName(tx, group.id, name, input.updatedAt, now));
}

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
      if (input.name !== undefined) await renameGroup(tx, group, input.name, input, now);
      if (input.color) await repo.updateMemberColor(tx, groupId, userId, input.color);
      if (input.partnerNickname !== undefined) {
        // Only a duo with two people has a "partner" to name.
        if (group.kind !== "duo" || group.memberCount < 2) throw new AppError("NOT_FOUND");
        await repo.updateMemberPartnerNickname(tx, groupId, userId, input.partnerNickname);
      }
      return loadGroup(tx, visible, userId, groupId);
    },
    now,
  );
}

const purgeDeadline = (now: Date) => addDays(now, config.group.archiveDays);

export async function leaveGroup(db: Db, userId: string, groupId: string, now: Date) {
  if (!isUuid(groupId)) throw new AppError("NOT_FOUND");
  return scoped(
    db,
    userId,
    async (tx, visible) => {
      assertWritable(await loadGroup(tx, visible, userId, groupId));
      const outcome = await repo.leaveGroup(tx, groupId, now, purgeDeadline(now));

      if (!outcome) throw new AppError("NOT_FOUND");
      return { archived: outcome === "archived" };
    },
    now,
  );
}

async function removeMyPerson(tx: Tx, groupId: string, now: Date, confirm?: string) {
  if (!unpairSchema.safeParse({ confirm }).success) {
    throw new AppError("VALIDATION", { fields: { confirm: "invalid" } });
  }
  const purgeAfter = addDays(now, config.duo.keepDays);
  if (!(await repo.archiveDuo(tx, groupId, now, purgeAfter))) throw new AppError("NOT_FOUND");
  return { purgeAfter };
}

/**
 * Deleting a friends group (owner) and removing My person (either person, with the typed word) are
 * the same request on purpose, see decisions/009. The kind decides which one runs.
 */
export async function deleteGroup(
  db: Db,
  userId: string,
  groupId: string,
  now: Date,
  confirm?: string,
) {
  if (!isUuid(groupId)) throw new AppError("NOT_FOUND");
  return scoped(
    db,
    userId,
    async (tx, visible) => {
      const group = await loadGroup(tx, visible, userId, groupId);
      assertWritable(group);
      if (group.kind === "duo") return removeMyPerson(tx, groupId, now, confirm);
      if (group.role !== "owner") throw new AppError("NOT_OWNER");
      const purgeAfter = purgeDeadline(now);
      if (!(await repo.archiveGroup(tx, groupId, now, purgeAfter))) throw new AppError("NOT_FOUND");
      return { purgeAfter };
    },
    now,
  );
}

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
