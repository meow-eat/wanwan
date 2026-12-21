import "server-only";

import { config } from "@/config";
import type { Db } from "@/db/client";
import { lockOwner, type Owner } from "@/db/lock-owner";
import { assertUpdated } from "@/db/optimistic";
import { type Scope, scoped, type Tx } from "@/db/scope";
import { daysBetween, type PlainDate } from "@/domain/plain-date";
import { specialDayDates } from "@/domain/special-day";
import { selectMyDuo } from "@/features/duo/server/repository";
import { AppError } from "@/lib/errors";
import { isUuid } from "@/lib/uuid";

import type { CreateSpecialDayInput, UpdateSpecialDayInput } from "../schema";
import * as repo from "./repository";

/** Where a new special day goes: an anniversary to the duo, anything else to the person. */
async function ownerFor(
  tx: Tx,
  visible: Scope,
  userId: string,
  kind: CreateSpecialDayInput["kind"],
): Promise<Owner> {
  if (kind !== "anniversary") return { userId };
  const duo = await selectMyDuo(tx, visible, userId);
  // A duo nobody has joined yet has one person; an anniversary needs two.
  if (!duo?.personId) throw new AppError("VALIDATION", { fields: { kind: "invalid" } });
  return { groupId: duo.groupId };
}

/** Every special day this person may read, and whether they have a person to share one with. */
export async function listSpecialDays(db: Db, userId: string, now: Date) {
  return scoped(
    db,
    userId,
    async (tx, visible) => {
      const [days, duo] = await Promise.all([
        repo.selectReadable(tx, visible, userId),
        selectMyDuo(tx, visible, userId),
      ]);
      // At most the limit per owner, so the list is never long enough to need pages.
      return { days, hasPerson: Boolean(duo?.personId) };
    },
    now,
  );
}

export async function createSpecialDay(
  db: Db,
  userId: string,
  input: CreateSpecialDayInput,
  now: Date,
) {
  return scoped(
    db,
    userId,
    async (tx, visible) => {
      const owner = await ownerFor(tx, visible, userId, input.kind);
      await lockOwner(tx, owner);
      if ((await repo.countOwned(tx, owner)) >= config.specialDay.maxPerOwner) {
        throw new AppError("SPECIAL_DAY_LIMIT");
      }
      return repo.insertSpecialDay(tx, owner, { ...input, createdBy: userId });
    },
    now,
  );
}

/** One special day, or a 404 when it does not exist or is not this person's to read. */
export async function getSpecialDay(db: Db, userId: string, id: string, now: Date) {
  return scoped(
    db,
    userId,
    async (tx, visible) => {
      if (!isUuid(id)) throw new AppError("NOT_FOUND");
      const row = await repo.selectOne(tx, visible, userId, id);
      if (!row) throw new AppError("NOT_FOUND");
      return row;
    },
    now,
  );
}

export async function updateSpecialDay(
  db: Db,
  userId: string,
  id: string,
  input: UpdateSpecialDayInput,
  now: Date,
) {
  return scoped(
    db,
    userId,
    async (tx, visible) => {
      if (!isUuid(id) || !(await repo.selectOne(tx, visible, userId, id))) {
        throw new AppError("NOT_FOUND");
      }
      const { updatedAt, ...changes } = input;
      const rows = await repo.updateSpecialDay(tx, id, changes, updatedAt, now);
      assertUpdated(rows);
      return rows[0]!;
    },
    now,
  );
}

export async function deleteSpecialDay(db: Db, userId: string, id: string, now: Date) {
  return scoped(
    db,
    userId,
    async (tx, visible) => {
      if (!isUuid(id) || !(await repo.selectOne(tx, visible, userId, id))) {
        throw new AppError("NOT_FOUND");
      }
      if (!(await repo.deleteSpecialDay(tx, id))) throw new AppError("NOT_FOUND");
    },
    now,
  );
}

/**
 * The special days that fall on `from`..`to`, for the calendar and Today (#28, #30). They are
 * information only: never an event, never busy. The range is cut like an event window so one
 * request cannot ask for centuries. Takes the open transaction so Today reads them in its own.
 */
export async function specialDaysInRange(
  tx: Tx,
  visible: Scope,
  userId: string,
  range: { from: PlainDate; to: PlainDate },
) {
  const { from, to } = range;
  if (to < from || daysBetween(from, to) >= config.event.maxWindowDays) {
    throw new AppError("VALIDATION", { fields: { to: "invalid" } });
  }
  // Only the list: the duo lookup in `listSpecialDays` is for the form, and would be a wasted query.
  const days = await repo.selectReadable(tx, visible, userId);
  return days
    .flatMap(({ id, kind, name, date, repeat }) =>
      specialDayDates({ date, repeat }, from, to).map((day) => ({ id, kind, name, date: day })),
    )
    .sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
}

export async function specialDaysBetween(
  db: Db,
  userId: string,
  range: { from: PlainDate; to: PlainDate },
  now: Date,
) {
  return scoped(db, userId, (tx, visible) => specialDaysInRange(tx, visible, userId, range), now);
}
