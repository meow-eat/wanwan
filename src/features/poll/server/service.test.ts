import { eq, sql } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { config } from "@/config";
import { getDb } from "@/db/client";
import { eventPollOptions, events } from "@/db/schema";
import { scoped } from "@/db/scope";
import { addPlainDays } from "@/domain/plain-date";
import { addComment, getThread } from "@/features/comments/server/service";
import { createEventSchema, updateEventSchema } from "@/features/events/schema";
import {
  createEvent,
  deleteEvent,
  getEvent,
  listComingGroupEvents,
  updateEvent,
} from "@/features/events/server/service";
import { deleteGroup } from "@/features/groups/server/service";
import { getRsvps, setRsvp } from "@/features/rsvp/server/service";
import { clearCrew, makeDuo, makeUser, MARCH_1, seedCrew } from "@/test/groups";
import { codeOf, viewerOf } from "@/test/helpers";
import { owner } from "@/test/owner-db";

import { createPollSchema, updatePollSchema } from "../schema";
import { createPoll, listGroupPolls, updatePoll } from "./service";

const db = getDb();
const NOW = MARCH_1;

let pim: ReturnType<typeof viewerOf>;
let nook: ReturnType<typeof viewerOf>;
let outsider: ReturnType<typeof viewerOf>;
let crew: string;

beforeEach(async () => {
  const seeded = await seedCrew();
  pim = viewerOf(seeded.pim, { hideByDefault: true });
  nook = viewerOf(seeded.nook);
  crew = seeded.crew;
  outsider = viewerOf(await makeUser("outsider"));
});

afterAll(clearCrew);

const evening = { startDate: "2027-03-05", startTime: "19:00", endTime: "22:00" };
const trip = { startDate: "2027-03-06", endDate: "2027-03-07" };
const body = (over: object = {}) => ({
  title: "Year-end party",
  groupId: crew,
  pollOptions: [evening, trip],
  ...over,
});
const start = (over: object = {}, who = pim) =>
  createPoll(db, who, createPollSchema.parse(body(over)), NOW);
const dates = (count: number) =>
  Array.from({ length: count }, (_, i) => ({ startDate: addPlainDays("2027-03-02", i) }));
const fieldsOf = (over: object) =>
  createPollSchema.safeParse(body(over)).error?.issues.map((issue) => issue.message);

describe("starting a vote", () => {
  it(`takes ${config.poll.minOptions} to ${config.poll.maxOptions} dates`, async () => {
    expect((await start({ pollOptions: dates(2) })).options).toHaveLength(2);
    expect((await start({ pollOptions: dates(10) })).options).toHaveLength(10);
    expect(fieldsOf({ pollOptions: dates(1) })).toEqual(["pollTooFew"]);
    expect(fieldsOf({ pollOptions: dates(11) })).toEqual(["pollTooMany"]);
  });

  it("keeps a timed date as instants and an all-day one as dates, soonest first", async () => {
    const poll = await start({ pollOptions: [trip, evening] });
    expect(poll.status).toBe("polling");
    expect(poll.options).toMatchObject([
      { allDay: false, startsAt: "2027-03-05T12:00:00.000Z", tz: "Asia/Bangkok" },
      { allDay: true, startDate: "2027-03-06", endDate: "2027-03-07", tz: null },
    ]);
  });

  it("is never Hidden, even for someone who hides new events", async () => {
    expect((await start()).hidden).toBe(false);
    expect(createPollSchema.safeParse(body({ hidden: true })).success).toBe(false);
  });

  it("refuses a date that is over, the same date twice and a missing half of a time", async () => {
    const past = { startDate: "2027-02-27" };
    expect(await codeOf(() => start({ pollOptions: [past, trip] }))).toBe("VALIDATION");
    expect(await codeOf(() => start({ pollOptions: [trip, trip] }))).toBe("VALIDATION");
    expect(fieldsOf({ pollOptions: [trip, { ...evening, endTime: null }] })).toEqual(["required"]);
  });

  it("is for friends groups the person is in", async () => {
    const duo = await makeDuo([pim.id, nook.id]);
    expect(await codeOf(() => start({ groupId: duo }))).toBe("VALIDATION");
    expect(await codeOf(() => start({}, outsider))).toBe("NOT_FOUND");
    await deleteGroup(db, pim.id, crew, NOW);
    expect(await codeOf(() => start())).toBe("GROUP_ARCHIVED");
  });
});

describe("a vote that is running", () => {
  it("is on the group page for members and on no calendar", async () => {
    const poll = await start();
    expect(await listGroupPolls(db, nook.id, crew, NOW)).toEqual([
      expect.objectContaining({
        eventId: poll.id,
        voted: 0,
        members: 3,
        byMe: false,
        creatorName: "pim",
      }),
    ]);
    expect(await listComingGroupEvents(db, nook, crew, NOW)).toEqual([]);
  });

  it("is listed newest first", async () => {
    await start({ title: "First" });
    await start({ title: "Second" });
    const listed = await listGroupPolls(db, pim.id, crew, NOW);
    expect(listed.map((poll) => poll.title)).toEqual(["Second", "First"]);
  });

  it("is a 404 to a non-member, also straight from the database", async () => {
    const poll = await start();
    expect(await codeOf(() => getEvent(db, outsider, poll.id, NOW))).toBe("NOT_FOUND");
    expect(await listGroupPolls(db, outsider.id, crew, NOW)).toEqual([]);
    const rows = await scoped(db, outsider.id, (tx) => tx.select().from(eventPollOptions), NOW);
    expect(rows).toEqual([]);
  });

  it("takes comments and answers", async () => {
    const poll = await start();
    expect((await setRsvp(db, nook.id, poll.id, { status: "going" }, NOW)).mine).toBe("going");
    expect((await getRsvps(db, pim.id, poll.id, NOW))?.members).toHaveLength(3);
    await addComment(db, nook.id, poll.id, { body: "Saturday?", groupId: crew }, NOW);
    expect((await getThread(db, pim.id, poll.id, NOW))?.comments).toHaveLength(1);
  });

  it("lets its creator change the words and delete it, and nobody else", async () => {
    const poll = await start();
    const edit = updatePollSchema.parse({
      polling: true,
      title: "New year party",
      place: "Pim's",
      updatedAt: poll.updatedAt,
    });
    expect(await codeOf(() => updatePoll(db, nook, poll.id, edit, NOW))).toBe("NOT_OWNER");
    const saved = await updatePoll(db, pim, poll.id, edit, NOW);
    expect(saved).toMatchObject({ title: "New year party", place: "Pim's" });
    expect(saved.options).toHaveLength(2);
    await deleteEvent(db, pim.id, poll.id, NOW);
    expect(await listGroupPolls(db, nook.id, crew, NOW)).toEqual([]);
  });

  it("cannot be given a time by an ordinary edit, nor a scheduled event be edited as a vote", async () => {
    const poll = await start();
    const whole = updateEventSchema.parse({
      title: "Party",
      groupId: crew,
      startDate: "2027-03-05",
      updatedAt: poll.updatedAt,
    });
    expect(await codeOf(() => updateEvent(db, pim, poll.id, whole, NOW))).toBe("CONFLICT");
    const input = createEventSchema.parse({ title: "Run", groupId: crew, startDate: "2027-03-05" });
    const run = await createEvent(db, pim, input, NOW);
    const words = updatePollSchema.parse({ polling: true, title: "Run", updatedAt: run.updatedAt });
    expect(await codeOf(() => updatePoll(db, pim, run.id, words, NOW))).toBe("CONFLICT");
  });
});

describe("the database", () => {
  const insert = (values: object) =>
    owner.db
      .insert(events)
      .values({ ownerId: pim.id, title: "Vote", status: "polling", ...values });

  it("refuses a vote that is personal, Hidden or repeating", async () => {
    await expect(insert({})).rejects.toThrow();
    await expect(insert({ groupId: crew, hidden: true })).rejects.toThrow();
    await expect(insert({ groupId: crew, rrule: "FREQ=DAILY" })).rejects.toThrow();
  });

  it("refuses a date with the wrong shape, and lets no one add to another's vote", async () => {
    const poll = await start();
    const eventId = poll.id;
    const add = (values: object) =>
      owner.db.insert(eventPollOptions).values({ eventId, ...values });
    await expect(add({ allDay: true, startDate: "2027-03-05" })).rejects.toThrow();
    await expect(
      add({ allDay: true, startDate: "2027-03-05", endDate: "2027-03-04" }),
    ).rejects.toThrow();
    const byNook = scoped(
      db,
      nook.id,
      (tx) =>
        tx
          .insert(eventPollOptions)
          .values({ eventId, allDay: true, startDate: "2027-03-09", endDate: "2027-03-09" }),
      NOW,
    );
    await expect(byNook).rejects.toThrow();
    const changed = scoped(
      db,
      pim.id,
      (tx) =>
        tx.execute(
          sql`delete from event_poll_options where ${eq(eventPollOptions.eventId, eventId)}`,
        ),
      NOW,
    );
    await expect(changed).rejects.toThrow();
  });
});
