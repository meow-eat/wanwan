import "server-only";

import { z } from "zod";

import { config } from "@/config";
import type { Db } from "@/db/client";
import { assertUpdated } from "@/db/optimistic";
import { type Scope, scoped, type Tx } from "@/db/scope";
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

export async function listGroups(db: Db, userId: string, cursor?: string) {
  const after = cursor && isUuid(cursor) ? cursor : undefined;
  const { pageSize, avatarPreview } = config.group;
  return scoped(db, userId, async (tx, visible) => {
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
  });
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

export async function getGroup(db: Db, userId: string, groupId: string) {
  if (!isUuid(groupId)) throw new AppError("NOT_FOUND");
  return scoped(db, userId, (tx, visible) => loadGroup(tx, visible, userId, groupId));
}

export async function createGroup(db: Db, userId: string, input: CreateGroupInput) {
  return scoped(db, userId, async (tx) => {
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
  });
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
  return scoped(db, userId, async (tx, visible) => {
    const group = await loadGroup(tx, visible, userId, groupId);
    if (input.name !== undefined && input.name !== group.name) {
      if (group.role !== "owner") throw new AppError("NOT_OWNER");
      // The schema already demands it with a name; this keeps direct callers honest.
      if (!input.updatedAt) throw new AppError("VALIDATION", { fields: { updatedAt: "required" } });
      assertUpdated(await repo.updateGroupName(tx, groupId, input.name, input.updatedAt, now));
    }
    if (input.color) await repo.updateMemberColor(tx, groupId, userId, input.color);
    return loadGroup(tx, visible, userId, groupId);
  });
}
