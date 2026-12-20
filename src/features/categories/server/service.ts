import "server-only";

import { config } from "@/config";
import type { Db } from "@/db/client";
import { assertUpdated } from "@/db/optimistic";
import { type Scope, scoped, type Tx } from "@/db/scope";
import { type CategoryColor, categoryColors } from "@/domain/enums";
import { selectGroup } from "@/features/groups/server/repository";
import { AppError } from "@/lib/errors";
import { isUuid } from "@/lib/uuid";

import { defaultCategories } from "../defaults";
import type { CreateCategoryInput, UpdateCategoryInput } from "../schema";
import * as repo from "./repository";

/** What the screen needs. `groupId` is not sent back: the caller already knows it. */
function toView<T extends { color: string; groupId: string | null }>({
  groupId: _groupId, // eslint-disable-line @typescript-eslint/no-unused-vars -- dropped on purpose
  color,
  ...row
}: T) {
  const known: CategoryColor = categoryColors.find((name) => name === color) ?? categoryColors[0];
  return { ...row, color: known };
}

type Target = { owner: repo.Owner; canEdit: boolean };

/**
 * Whose categories these are, and whether this person may change them. A group the person cannot
 * see is a 404, so its existence is not revealed.
 */
async function resolveTarget(
  tx: Tx,
  visible: Scope,
  userId: string,
  groupId: string | undefined,
): Promise<Target & { archived: boolean }> {
  if (!groupId) return { owner: { userId }, canEdit: true, archived: false };
  if (!isUuid(groupId)) throw new AppError("NOT_FOUND");
  const group = await selectGroup(tx, visible, userId, groupId);
  if (!group) throw new AppError("NOT_FOUND");
  const archived = group.status === "archived";
  // A duo has no owner between two equals, so either person may change its categories.
  const canEdit = !archived && (group.ownerId === userId || group.kind === "duo");
  return { owner: { groupId }, canEdit, archived };
}

function assertEditable(target: Target & { archived: boolean }) {
  if (target.archived) throw new AppError("GROUP_ARCHIVED");
  if (!target.canEdit) throw new AppError("NOT_OWNER");
}

export async function listCategories(
  db: Db,
  userId: string,
  groupId: string | undefined,
  now: Date,
) {
  return scoped(
    db,
    userId,
    async (tx, visible) => {
      const target = await resolveTarget(tx, visible, userId, groupId);
      // An archived group is read-only, so it is not given defaults it never had.
      if (!target.archived) {
        await repo.seedDefaults(
          tx,
          "groupId" in target.owner ? target.owner.groupId : null,
          defaultCategories,
        );
      }
      const rows = await repo.selectCategories(tx, userId, target.owner);
      return { categories: rows.map(toView), canEdit: target.canEdit };
    },
    now,
  );
}

export async function createCategory(
  db: Db,
  userId: string,
  input: CreateCategoryInput,
  now: Date,
) {
  return scoped(
    db,
    userId,
    async (tx, visible) => {
      const target = await resolveTarget(tx, visible, userId, input.groupId);
      assertEditable(target);
      await repo.lockOwner(tx, target.owner);
      if ((await repo.countCategories(tx, target.owner)) >= config.category.maxPerOwner) {
        throw new AppError("CATEGORY_LIMIT");
      }
      const sort = await repo.nextSort(tx, target.owner);
      return toView(
        await repo.insertCategory(tx, target.owner, { name: input.name, color: input.color, sort }),
      );
    },
    now,
  );
}

/** Finds a category the person can see, and the right to change it. Others get a 404. */
async function loadEditable(tx: Tx, visible: Scope, userId: string, id: string) {
  if (!isUuid(id)) throw new AppError("NOT_FOUND");
  const row = await repo.selectCategory(tx, visible, userId, id);
  if (!row) throw new AppError("NOT_FOUND");
  const target = await resolveTarget(tx, visible, userId, row.groupId ?? undefined);
  return { row, target };
}

export async function updateCategory(
  db: Db,
  userId: string,
  id: string,
  input: UpdateCategoryInput,
  now: Date,
) {
  return scoped(
    db,
    userId,
    async (tx, visible) => {
      const { target } = await loadEditable(tx, visible, userId, id);
      assertEditable(target);
      const { updatedAt, ...changes } = input;
      const rows = await repo.updateCategory(tx, id, changes, updatedAt, now);
      assertUpdated(rows);
      return toView(rows[0]!);
    },
    now,
  );
}

export async function deleteCategory(db: Db, userId: string, id: string, now: Date) {
  return scoped(
    db,
    userId,
    async (tx, visible) => {
      const { target } = await loadEditable(tx, visible, userId, id);
      assertEditable(target);
      // Events and wishes in it keep going with no category (ON DELETE SET NULL).
      if (!(await repo.deleteCategory(tx, id))) throw new AppError("NOT_FOUND");
    },
    now,
  );
}

/** `ids` must be every category of the owner. A different set means someone changed the list. */
export async function reorderCategories(
  db: Db,
  userId: string,
  input: { groupId?: string; ids: string[] },
  now: Date,
) {
  return scoped(
    db,
    userId,
    async (tx, visible) => {
      const target = await resolveTarget(tx, visible, userId, input.groupId);
      assertEditable(target);
      await repo.lockOwner(tx, target.owner);
      const current = await repo.selectIds(tx, target.owner);
      const sameSet =
        new Set(input.ids).size === input.ids.length &&
        input.ids.length === current.length &&
        current.every((id) => input.ids.includes(id));
      if (!sameSet) throw new AppError("CONFLICT");
      if (input.ids.length > 0) await repo.updateSorts(tx, input.ids);
    },
    now,
  );
}
