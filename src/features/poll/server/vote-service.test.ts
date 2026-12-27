import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { getDb } from "@/db/client";
import { eventPollVotes, groupMembers } from "@/db/schema";
import { scoped } from "@/db/scope";
import { createEventSchema } from "@/features/events/schema";
import { createEvent, deleteEvent, getEvent } from "@/features/events/server/service";
import { leaveGroup } from "@/features/groups/server/service";
import { getRsvps, setRsvp } from "@/features/rsvp/server/service";
import { clearCrew, days, makeDuo, makeGroup, makeUser, MARCH_1, seedCrew } from "@/test/groups";
import { codeOf, viewerOf } from "@/test/helpers";
import { owner } from "@/test/owner-db";

import { createPollSchema } from "../schema";
import { createPoll, listGroupPolls } from "./service";
import { getPollBoard, pickDate, setVotes } from "./vote-service";

const db = getDb();
const NOW = MARCH_1;

let pim: ReturnType<typeof viewerOf>;
let nook: ReturnType<typeof viewerOf>;
let mew: ReturnType<typeof viewerOf>;
let outsider: ReturnType<typeof viewerOf>;
let crew: string;
let pollId: string;
let friday: string;
let trip: string;

beforeEach(async () => {
  const seeded = await seedCrew();
  [pim, nook, mew] = [viewerOf(seeded.pim), viewerOf(seeded.nook), viewerOf(seeded.mew)];
  crew = seeded.crew;
  outsider = viewerOf(await makeUser("outsider"));
  const poll = await createPoll(
    db,
    pim,
    createPollSchema.parse({
      title: "Party",
      groupId: crew,
      pollOptions: [
        { startDate: "2027-03-05", startTime: "19:00", endTime: "22:00" },
        { startDate: "2027-03-06", endDate: "2027-03-07" },
      ],
    }),
    NOW,
  );
  pollId = poll.id;
  [friday, trip] = [poll.options[0]!.id, poll.options[1]!.id];
});

afterAll(clearCrew);

const evening = { startDate: "2027-03-05", startTime: "20:00", endTime: "21:00" };
const event = (who: typeof pim, over: object = {}) =>
  createEvent(
    db,
    who,
    createEventSchema.parse({ title: "Secret dinner", place: "Home", ...evening, ...over }),
    NOW,
  );
const board = async (who = pim, at = NOW) => (await getPollBoard(db, who, pollId, at))!;
const busyOnFriday = async () => (await board()).options[0]!.busyIds;
const vote = (who: typeof pim, optionIds: string[], at = NOW) =>
  setVotes(db, who, pollId, { optionIds }, at);
const pick = (who: typeof pim, optionId: string, at = NOW) =>
  pickDate(db, who, pollId, { optionId }, at);

describe("who is busy", () => {
  it("is someone with their own event then, and the answer says nothing about it", async () => {
    await event(nook);
    const seen = await board();
    expect(seen.options[0]!.busyIds).toEqual([nook.id]);
    expect(seen.options[1]!.busyIds).toEqual([]);
    expect(JSON.stringify(seen)).not.toMatch(/Secret dinner|Home|20:00/);
  });

  it("never comes from a Hidden event", async () => {
    await event(nook, { hidden: true });
    expect(await busyOnFriday()).toEqual([]);
  });

  it("comes from Going in another group, not from an invite with no answer or a Maybe", async () => {
    const other = await makeGroup("Run club", [mew.id, nook.id]);
    const run = await event(mew, { groupId: other });
    expect(await busyOnFriday()).toEqual([mew.id]);
    await setRsvp(db, nook.id, run.id, { status: "maybe" }, NOW);
    expect(await busyOnFriday()).toEqual([mew.id]);
    await setRsvp(db, nook.id, run.id, { status: "going" }, NOW);
    expect(await busyOnFriday()).toEqual([nook.id, mew.id]);
    await setRsvp(db, mew.id, run.id, { status: "not_going" }, NOW);
    expect(await busyOnFriday()).toEqual([nook.id]);
  });

  it("counts a duo event for both, and a partner's own event only for them", async () => {
    const partner = viewerOf(await makeUser("bee"));
    const duo = await makeDuo([nook.id, partner.id]);
    await event(partner);
    expect(await busyOnFriday()).toEqual([]);
    await event(partner, { groupId: duo });
    expect(await busyOnFriday()).toEqual([nook.id]);
  });

  it("does not make the group owner busy with an event a leaver handed over", async () => {
    await event(nook, { groupId: crew });
    expect(await busyOnFriday()).toEqual([nook.id]);
    await leaveGroup(db, nook.id, crew, NOW);
    expect(await busyOnFriday()).toEqual([]);
  });

  it("drops a deleted event", async () => {
    const own = await event(nook);
    await deleteEvent(db, nook.id, own.id, NOW);
    expect(await busyOnFriday()).toEqual([]);
  });

  it("is free for someone who ticked the date, though their own card stays grey", async () => {
    await event(nook);
    await vote(nook, [friday]);
    const [first] = (await board(nook)).options;
    expect(first).toMatchObject({ freeIds: [nook.id], busyIds: [], youBusy: true, mine: true });
  });

  it("is told only to members of the voting group", async () => {
    await event(nook);
    expect(await codeOf(() => getPollBoard(db, outsider, pollId, NOW))).toBe("NOT_FOUND");
    const rows = await scoped(
      db,
      outsider.id,
      (tx) => tx.execute(`select * from app_poll_busy('${pollId}'::uuid)`),
      NOW,
    );
    expect(rows.rows).toEqual([]);
  });
});

describe("voting", () => {
  it("replaces the ticks, and remembers someone who can make none", async () => {
    await vote(nook, [friday, trip]);
    const after = await vote(nook, [trip]);
    expect(after.options.map((option) => option.mine)).toEqual([false, true]);
    await vote(mew, []);
    expect((await board(mew)).saved).toBe(true);
    expect((await listGroupPolls(db, pim.id, crew, NOW))[0]).toMatchObject({
      voted: 2,
      members: 3,
    });
  });

  it("does not count someone who left", async () => {
    await vote(nook, [friday]);
    await leaveGroup(db, nook.id, crew, NOW);
    const seen = await board();
    expect(seen.options[0]!.freeIds).toEqual([]);
    expect(seen.members).toHaveLength(2);
  });

  it("refuses an outsider, a date of another vote and a date that is over", async () => {
    expect(await codeOf(() => vote(outsider, [friday]))).toBe("NOT_FOUND");
    expect(await codeOf(() => vote(nook, [crew]))).toBe("VALIDATION");
    const later = days(NOW, 4.5);
    expect(await codeOf(() => vote(nook, [friday], later))).toBe("VALIDATION");
    expect(await codeOf(() => pick(pim, friday, later))).toBe("VALIDATION");
  });

  it("takes nothing once every date is over", async () => {
    expect(await codeOf(() => vote(nook, [], days(NOW, 30)))).toBe("VALIDATION");
    expect((await board(nook)).saved).toBe(false);
  });

  it("cannot be written for someone else", async () => {
    const forged = scoped(
      db,
      nook.id,
      (tx) => tx.insert(eventPollVotes).values({ optionId: friday, userId: mew.id }),
      NOW,
    );
    await expect(forged).rejects.toThrow();
  });
});

describe("picking", () => {
  it("is for the creator alone", async () => {
    expect(await codeOf(() => pick(nook, friday))).toBe("NOT_OWNER");
    expect((await board(nook)).canPick).toBe(false);
    expect((await board(nook)).pickerName).toBe("pim");
  });

  it("gives the event that time, closes the vote and keeps the answers", async () => {
    await setRsvp(db, nook.id, pollId, { status: "going" }, NOW);
    const picked = await pick(pim, friday);
    expect(picked).toMatchObject({ allDay: false, startTime: "19:00", endTime: "22:00" });
    expect(await getPollBoard(db, pim, pollId, NOW)).toBeNull();
    expect(await listGroupPolls(db, pim.id, crew, NOW)).toEqual([]);
    expect((await getEvent(db, nook, pollId, NOW)).status).toBe("scheduled");
    expect((await getRsvps(db, nook.id, pollId, NOW))?.mine).toBe("going");
    expect(await codeOf(() => vote(nook, [friday]))).toBe("CONFLICT");
    expect(await codeOf(() => pick(pim, trip))).toBe("CONFLICT");
  });

  it("takes an all-day date too", async () => {
    expect(await pick(pim, trip)).toMatchObject({
      allDay: true,
      startDate: "2027-03-06",
      endDate: "2027-03-07",
    });
  });

  it("passes to the group owner when the creator leaves", async () => {
    await owner.db.delete(groupMembers);
    const other = await makeGroup("Again", [pim.id, nook.id]);
    const poll = await createPoll(
      db,
      nook,
      createPollSchema.parse({
        title: "Trip",
        groupId: other,
        pollOptions: [{ startDate: "2027-03-05" }, { startDate: "2027-03-06" }],
      }),
      NOW,
    );
    await leaveGroup(db, nook.id, other, NOW);
    const option = poll.options[0]!.id;
    const picked = await pickDate(db, pim, poll.id, { optionId: option }, NOW);
    expect(picked.startDate).toBe("2027-03-05");
  });
});
