import "server-only";

import type { Db } from "@/db/client";
import { type Scope, scoped, type Tx } from "@/db/scope";
import { memberAvatarVersion } from "@/domain/avatar-version";
import { busyByOption, type BusyTime } from "@/domain/busy";
import { isPastOption } from "@/domain/poll";
import { plainDateIn } from "@/domain/zoned-time";
import * as eventRepo from "@/features/events/server/repository";
import {
  assertCanEdit,
  holdInGroup,
  holdMember,
  loadVisible,
  type Viewer,
} from "@/features/events/server/service";
import { repeatOfRow, timeOfRow, toEventView, toPollView } from "@/features/events/server/view";
import { selectMembers } from "@/features/groups/server/repository";
import { AppError } from "@/lib/errors";

import type { PickInput, VotesInput } from "../schema";
import * as repo from "./repository";

type EventRow = Awaited<ReturnType<typeof loadVisible>>;

/** Only an event of a friends group is voted on. */
function isFriendsEvent(row: EventRow): row is EventRow & { groupId: string } {
  return row.groupKind === "friends" && row.groupId !== null;
}

/** The offered dates as `src/domain` reads them, with which of them are over for this person. */
async function loadDates(tx: Tx, eventId: string, viewer: Viewer, now: Date) {
  const rows = await repo.selectOptions(tx, eventId);
  const today = plainDateIn(now, viewer.timezone);
  const dates = rows.map((row) => {
    const time = timeOfRow(row);
    return { id: row.id, row, time, past: isPastOption(time, now, today) };
  });
  return { rows, dates };
}

const busyTimeOf = (row: repo.BusyRow): BusyTime => {
  const instant = (value: string | null) => (value === null ? null : new Date(value));
  const event = {
    allDay: row.all_day,
    startDate: row.start_date,
    endDate: row.end_date,
    startsAt: instant(row.starts_at),
    endsAt: instant(row.ends_at),
    tz: row.tz,
    rrule: row.rrule,
    rruleUntil: instant(row.rrule_until),
  };
  return {
    userId: row.user_id,
    timeZone: row.timezone,
    time: timeOfRow(event),
    repeat: repeatOfRow(event),
  };
};

async function boardOf(tx: Tx, visible: Scope, viewer: Viewer, row: EventRow, now: Date) {
  const groupId = row.groupId!;
  const archived = row.groupStatus === "archived";
  const { rows, dates } = await loadDates(tx, row.id, viewer, now);
  const votes = await repo.selectVotes(tx, row.id);
  const voters = await repo.selectVoters(tx, row.id);
  const members = (await selectMembers(tx, visible, [groupId])).map((member) => ({
    userId: member.userId,
    nickname: member.nickname,
    avatarVersion: memberAvatarVersion(member.avatarPath, archived, member.userId === viewer.id),
  }));
  const busy = busyByOption(
    dates.filter((date) => !date.past),
    (await repo.selectBusyTimes(tx, row.id)).map(busyTimeOf),
  );
  const past = new Set(dates.filter((date) => date.past).map((date) => date.id));
  const options = toPollView(row, rows, viewer.id).options.map((option) => {
    const ticked = new Set(votes.filter((v) => v.optionId === option.id).map((v) => v.userId));
    const taken = busy.get(option.id) ?? new Set<string>();
    const present = members.map((member) => member.userId);
    return {
      ...option,
      past: past.has(option.id),
      freeIds: present.filter((id) => ticked.has(id)),
      // A tick wins: someone who says the date works is free, whatever their calendar holds.
      busyIds: present.filter((id) => taken.has(id) && !ticked.has(id)),
      youBusy: taken.has(viewer.id),
      mine: ticked.has(viewer.id),
    };
  });
  return {
    closed: archived,
    canPick: !archived && row.ownerId === viewer.id,
    pickerName: members.find((member) => member.userId === row.ownerId)?.nickname ?? null,
    saved: voters.some((voter) => voter.userId === viewer.id),
    members,
    options,
  };
}

export type PollBoardView = Awaited<ReturnType<typeof boardOf>>;
export type BoardOption = PollBoardView["options"][number];

/** `null` for an event that is not being voted on. */
export async function getPollBoard(db: Db, viewer: Viewer, eventId: string, now: Date) {
  return scoped(
    db,
    viewer.id,
    async (tx, visible) => {
      const row = await loadVisible(tx, visible, viewer.id, eventId);
      if (row.status !== "polling") return null;
      return boardOf(tx, visible, viewer, row, now);
    },
    now,
  );
}

export async function setVotes(
  db: Db,
  viewer: Viewer,
  eventId: string,
  input: VotesInput,
  now: Date,
) {
  return scoped(
    db,
    viewer.id,
    async (tx, visible) => {
      const row = await loadVisible(tx, visible, viewer.id, eventId);
      if (!isFriendsEvent(row)) throw new AppError("NOT_FOUND");
      if (row.groupStatus === "archived") throw new AppError("GROUP_ARCHIVED");
      // Held, so a pick running now is waited for and then seen.
      const held = await holdInGroup(tx, visible, viewer.id, row.id, row.groupId);
      if (held.status !== "polling") throw new AppError("CONFLICT");
      const { dates } = await loadDates(tx, row.id, viewer, now);
      const open = dates.filter((date) => !date.past).map((date) => date.id);
      // With every date over, saving would only record someone as having voted.
      if (open.length === 0 || input.optionIds.some((id) => !open.includes(id))) {
        throw new AppError("VALIDATION", { fields: { optionIds: "pollClosedDate" } });
      }
      await repo.replaceVotes(tx, row.id, viewer.id, open, input.optionIds);
      return boardOf(tx, visible, viewer, held, now);
    },
    now,
  );
}

/** The vote closes and the event takes the time of the picked date. RSVP answers stay. */
export async function pickDate(
  db: Db,
  viewer: Viewer,
  eventId: string,
  input: PickInput,
  now: Date,
) {
  return scoped(
    db,
    viewer.id,
    async (tx, visible) => {
      const row = await loadVisible(tx, visible, viewer.id, eventId);
      if (!isFriendsEvent(row)) throw new AppError("NOT_FOUND");
      assertCanEdit(row, viewer.id);
      await holdMember(tx, row.groupId, row.ownerId);
      const { dates } = await loadDates(tx, row.id, viewer, now);
      const date = dates.find((candidate) => candidate.id === input.optionId);
      if (!date || date.past) {
        throw new AppError("VALIDATION", { fields: { optionId: "pollClosedDate" } });
      }
      const { allDay, startDate, endDate, startsAt, endsAt, tz } = date.row;
      const time = { allDay, startDate, endDate, startsAt, endsAt, tz };
      const closed = await repo.closePoll(tx, row.id, time, now);
      if (closed.length === 0) throw new AppError("CONFLICT");
      await repo.markPicked(tx, date.id);
      return toEventView((await eventRepo.selectEvent(tx, visible, viewer.id, row.id))!, viewer.id);
    },
    now,
  );
}
