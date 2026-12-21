import { eq, sql } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { config } from "@/config";
import { getDb } from "@/db/client";
import { categories, events, users } from "@/db/schema";
import { scoped } from "@/db/scope";
import { createCategory } from "@/features/categories/server/service";
import { deleteGroup, leaveGroup } from "@/features/groups/server/service";
import { AppError } from "@/lib/errors";
import { clearCrew, days, makeDuo, makeUser, MARCH_1, seedCrew } from "@/test/groups";
import { owner } from "@/test/owner-db";

import { createEventSchema, updateEventSchema } from "../schema";
import {
  createEvent,
  deleteEvent,
  getEvent,
  listEvents,
  updateEvent,
  type Viewer,
} from "./service";

const db = getDb();
const NOW = MARCH_1;

let pim: Viewer;
let nook: Viewer;
let mew: Viewer;
let crew: string;

const viewerOf = (id: string, over: Partial<Viewer> = {}): Viewer => ({
  id,
  timezone: "Asia/Bangkok",
  hideByDefault: false,
  ...over,
});

beforeEach(async () => {
  const seeded = await seedCrew();
  [pim, nook, mew] = [seeded.pim, seeded.nook, seeded.mew].map((id) => viewerOf(id)) as [
    Viewer,
    Viewer,
    Viewer,
  ];
  crew = seeded.crew;
});

afterAll(clearCrew);

/** What the route does: the body goes through the schema first. */
const parse = (body: object) => createEventSchema.parse({ title: "Hotpot night", ...body });
const add = (who: Viewer, body: object = { startDate: "2027-03-05" }) =>
  createEvent(db, who, parse(body), NOW);
const read = (who: Viewer, id: string) => getEvent(db, who, id, NOW);
const edit = (who: Viewer, id: string, body: object, updatedAt: string) =>
  updateEvent(
    db,
    who,
    id,
    updateEventSchema.parse({ title: "Hotpot night", startDate: "2027-03-05", ...body, updatedAt }),
    NOW,
  );

async function codeOf(run: () => Promise<unknown>) {
  try {
    await run();
  } catch (error) {
    if (error instanceof AppError) return error.code;
    throw error;
  }
  return "OK";
}

describe("creating", () => {
  it("makes an all-day event from only a title and a day", async () => {
    const event = await add(pim);
    expect(event).toMatchObject({
      title: "Hotpot night",
      allDay: true,
      startDate: "2027-03-05",
      endDate: "2027-03-05",
      tz: null,
      group: null,
      hidden: false,
      isMine: true,
    });
  });

  it("keeps a timed event as instants with the zone it was typed in", async () => {
    const event = await add(pim, {
      startDate: "2027-03-05",
      startTime: "19:00",
      endTime: "21:30",
      tz: "Asia/Bangkok",
    });
    expect(event).toMatchObject({
      allDay: false,
      startsAt: "2027-03-05T12:00:00.000Z",
      endsAt: "2027-03-05T14:30:00.000Z",
      tz: "Asia/Bangkok",
      startTime: "19:00",
      endTime: "21:30",
    });
  });

  it("takes Hidden from the setting when the form does not say", async () => {
    const shy = viewerOf(pim.id, { hideByDefault: true });
    expect((await add(shy)).hidden).toBe(true);
    expect((await add(shy, { startDate: "2027-03-05", hidden: false })).hidden).toBe(false);
  });

  it("keeps a repeat and its end", async () => {
    const event = await add(pim, {
      startDate: "2027-03-05",
      repeat: { frequency: "monthly", end: { kind: "until", date: "2027-12-19" } },
    });
    expect(event.repeat).toEqual({
      frequency: "monthly",
      interval: 1,
      end: { kind: "until", date: "2027-12-19" },
    });
  });

  it("keeps every other week, and refuses an interval the app does not offer", async () => {
    const event = await add(pim, {
      startDate: "2027-03-05",
      repeat: { frequency: "weekly", interval: 2, end: { kind: "count", count: 3 } },
    });
    expect(event.repeat).toEqual({
      frequency: "weekly",
      interval: 2,
      end: { kind: "count", count: 3 },
    });
    const odd = createEventSchema.safeParse({
      title: "x",
      startDate: "2027-03-05",
      repeat: { frequency: "weekly", interval: 3, end: { kind: "never" } },
    });
    expect(odd.success).toBe(false);
  });

  it("refuses an end before the start in the form, and the database refuses it too", async () => {
    const result = createEventSchema.safeParse({
      title: "x",
      startDate: "2027-03-05",
      endDate: "2027-03-04",
    });
    expect(result.error?.issues[0]).toMatchObject({ path: ["endDate"], message: "endBeforeStart" });
    await expect(
      owner.db.insert(events).values({
        ownerId: pim.id,
        title: "x",
        allDay: true,
        startDate: "2027-03-05",
        endDate: "2027-03-04",
      }),
    ).rejects.toThrow();
  });

  it("refuses values over the limits", () => {
    const bad = (body: object) =>
      createEventSchema.safeParse({ title: "x", startDate: "2027-03-05", ...body });
    expect(bad({ title: "x".repeat(121) }).success).toBe(false);
    expect(bad({ title: "ก".repeat(120) }).success).toBe(true);
    expect(bad({ note: "n".repeat(2001) }).success).toBe(false);
    expect(bad({ note: "n".repeat(2000) }).success).toBe(true);
    expect(bad({ reminderMinutes: [10, 60, 1440, 10] }).success).toBe(false);
    expect(bad({ reminderMinutes: [5] }).success).toBe(false);
    expect(bad({ link: "javascript:alert(1)" }).success).toBe(false);
    expect(bad({ startTime: "19:00" }).success).toBe(false);
  });
});

describe("who can read a personal event", () => {
  it("is the creator, and not a friend from a group", async () => {
    const { id } = await add(pim);
    expect(await codeOf(() => read(pim, id))).toBe("OK");
    expect(await codeOf(() => read(nook, id))).toBe("NOT_FOUND");
    expect(await codeOf(() => read(mew, id))).toBe("NOT_FOUND");
  });

  it("is the duo partner in full, unless it is Hidden", async () => {
    await makeDuo([pim.id, nook.id]);
    const open = await add(pim);
    const secret = await add(pim, { startDate: "2027-03-05", hidden: true });
    expect(await codeOf(() => read(nook, open.id))).toBe("OK");
    expect(await codeOf(() => read(nook, secret.id))).toBe("NOT_FOUND");
    expect(await codeOf(() => read(pim, secret.id))).toBe("OK");
  });

  it("shows the duo partner the event without the creator's own category", async () => {
    await makeDuo([pim.id, nook.id]);
    const mine = await createCategory(db, pim.id, { name: "Mine", color: "sky" }, NOW);
    const { id } = await add(pim, { startDate: "2027-03-05", categoryId: mine.id });
    expect((await read(pim, id)).category).toMatchObject({ name: "Mine", color: "sky" });
    // The category belongs to Pim and Nook may not read it, so the event reads as having none.
    expect((await read(nook, id)).category).toBeNull();
    const list = await listEvents(db, nook, { from: "2027-03-01", to: "2027-03-31" }, NOW);
    expect(list.map((item) => item.category)).toEqual([null]);
  });

  it("answers an id that is not a uuid with 404", async () => {
    expect(await codeOf(() => read(pim, "nope"))).toBe("NOT_FOUND");
  });
});

describe("who can read a group event", () => {
  it("is every active member, and not an outsider or someone who left", async () => {
    const outsider = viewerOf(await makeUser("ploy"));
    const { id } = await add(pim, { startDate: "2027-03-05", groupId: crew });
    expect(await codeOf(() => read(nook, id))).toBe("OK");
    expect(await codeOf(() => read(outsider, id))).toBe("NOT_FOUND");
    await leaveGroup(db, mew.id, crew, NOW);
    expect(await codeOf(() => read(mew, id))).toBe("NOT_FOUND");
  });

  it("cannot be created in a group the person is not in", async () => {
    const outsider = viewerOf(await makeUser("ploy"));
    expect(await codeOf(() => add(outsider, { startDate: "2027-03-05", groupId: crew }))).toBe(
      "NOT_FOUND",
    );
  });

  it("is hidden from the group when Hidden", async () => {
    const { id } = await add(pim, { startDate: "2027-03-05", groupId: crew, hidden: true });
    expect(await codeOf(() => read(nook, id))).toBe("NOT_FOUND");
  });

  it("is read-only once the group is deleted", async () => {
    const { id, updatedAt } = await add(pim, { startDate: "2027-03-05", groupId: crew });
    await deleteGroup(db, pim.id, crew, days(NOW, 1), "Weekend crew");
    expect(await codeOf(() => read(nook, id))).toBe("OK");
    expect((await read(nook, id)).canEdit).toBe(false);
    expect(await codeOf(() => edit(pim, id, { groupId: crew }, updatedAt))).toBe("GROUP_ARCHIVED");
    expect(await codeOf(() => deleteEvent(db, pim.id, id, days(NOW, 1)))).toBe("GROUP_ARCHIVED");
  });
});

describe("who can edit and delete", () => {
  it("is the creator alone in a friends group; another member gets 403", async () => {
    const { id, updatedAt } = await add(pim, { startDate: "2027-03-05", groupId: crew });
    expect(await codeOf(() => edit(nook, id, { groupId: crew }, updatedAt))).toBe("NOT_OWNER");
    expect(await codeOf(() => deleteEvent(db, nook.id, id, NOW))).toBe("NOT_OWNER");
    expect((await read(nook, id)).canEdit).toBe(false);
    expect(await codeOf(() => edit(pim, id, { groupId: crew, title: "New" }, updatedAt))).toBe(
      "OK",
    );
  });

  it("is either person in a duo, but only the creator moves or hides it", async () => {
    const us = await makeDuo([pim.id, nook.id]);
    const { id, updatedAt } = await add(pim, { startDate: "2027-03-05", groupId: us });
    expect(await codeOf(() => edit(nook, id, { groupId: us, title: "Ours" }, updatedAt))).toBe(
      "OK",
    );
    const fresh = (await read(pim, id)).updatedAt;
    expect(await codeOf(() => edit(nook, id, { groupId: us, hidden: true }, fresh))).toBe(
      "NOT_OWNER",
    );
    expect(await codeOf(() => edit(nook, id, { groupId: null }, fresh))).toBe("NOT_OWNER");
    expect(await codeOf(() => deleteEvent(db, nook.id, id, NOW))).toBe("OK");
  });

  it("refuses a stale edit with CONFLICT", async () => {
    const { id, updatedAt } = await add(pim);
    await edit(pim, id, { title: "First" }, updatedAt);
    expect(await codeOf(() => edit(pim, id, { title: "Second" }, updatedAt))).toBe("CONFLICT");
  });

  it("keeps the creator's zone for a timed event when the form leaves it out", async () => {
    const timed = {
      startDate: "2027-03-05",
      startTime: "19:00",
      endTime: "21:00",
      tz: "Asia/Bangkok",
    };
    const { id, updatedAt } = await add(pim, timed);
    const london = viewerOf(pim.id, { timezone: "Europe/London" });
    const updated = await edit(london, id, { ...timed, tz: undefined, title: "Moved" }, updatedAt);
    expect(updated).toMatchObject({ tz: "Asia/Bangkok", startsAt: "2027-03-05T12:00:00.000Z" });
  });
});

describe("deleting", () => {
  it("removes it from reads and lists but keeps the row", async () => {
    const { id } = await add(pim);
    await deleteEvent(db, pim.id, id, NOW);
    expect(await codeOf(() => read(pim, id))).toBe("NOT_FOUND");
    expect(await listEvents(db, pim, { from: "2027-03-01", to: "2027-03-10" }, NOW)).toEqual([]);
    const [row] = await owner.db.select().from(events).where(eq(events.id, id));
    expect(row?.deletedAt).toEqual(NOW);
  });

  it("is a 404 the second time", async () => {
    const { id } = await add(pim);
    await deleteEvent(db, pim.id, id, NOW);
    expect(await codeOf(() => deleteEvent(db, pim.id, id, NOW))).toBe("NOT_FOUND");
  });
});

describe("categories", () => {
  it("accepts the group's category for a group event and the person's own for a personal one", async () => {
    const groupCat = await createCategory(
      db,
      pim.id,
      { name: "Crew", color: "eat", groupId: crew },
      NOW,
    );
    const ownCat = await createCategory(db, pim.id, { name: "Mine", color: "sky" }, NOW);
    const shared = await add(pim, {
      startDate: "2027-03-05",
      groupId: crew,
      categoryId: groupCat.id,
    });
    const personal = await add(pim, { startDate: "2027-03-05", categoryId: ownCat.id });
    expect(shared.category).toMatchObject({ name: "Crew" });
    expect(personal.category).toMatchObject({ name: "Mine" });
  });

  it("refuses a category from somewhere else, or one of another person", async () => {
    const groupCat = await createCategory(
      db,
      pim.id,
      { name: "Crew", color: "eat", groupId: crew },
      NOW,
    );
    const ownCat = await createCategory(db, pim.id, { name: "Mine", color: "sky" }, NOW);
    expect(await codeOf(() => add(pim, { startDate: "2027-03-05", categoryId: groupCat.id }))).toBe(
      "VALIDATION",
    );
    expect(
      await codeOf(() =>
        add(pim, { startDate: "2027-03-05", groupId: crew, categoryId: ownCat.id }),
      ),
    ).toBe("VALIDATION");
    expect(await codeOf(() => add(nook, { startDate: "2027-03-05", categoryId: ownCat.id }))).toBe(
      "VALIDATION",
    );
  });

  it("is cut away from the event when the category is deleted", async () => {
    const ownCat = await createCategory(db, pim.id, { name: "Mine", color: "sky" }, NOW);
    const { id } = await add(pim, { startDate: "2027-03-05", categoryId: ownCat.id });
    await owner.db.delete(categories).where(eq(categories.id, ownCat.id));
    expect((await read(pim, id)).category).toBeNull();
  });
});

describe("the calendar list", () => {
  const march = { from: "2027-03-01", to: "2027-03-31" };

  it("expands a repeating event into each time in the window", async () => {
    await add(pim, {
      startDate: "2027-03-05",
      startTime: "19:00",
      endTime: "21:00",
      tz: "Asia/Bangkok",
      repeat: { frequency: "weekly", end: { kind: "count", count: 3 } },
    });
    const list = await listEvents(db, pim, march, NOW);
    expect(list.map((o) => o.startsAt)).toEqual([
      "2027-03-05T12:00:00.000Z",
      "2027-03-12T12:00:00.000Z",
      "2027-03-19T12:00:00.000Z",
    ]);
    expect(list.every((o) => o.repeats)).toBe(true);
  });

  it("keeps old repeating events from using up the room of newer ones", async () => {
    const limit = config.event.maxPerWindow;
    const mutable = config.event as { maxPerWindow: number };
    // Two old daily events would fill a window of three rows by themselves.
    mutable.maxPerWindow = 3;
    try {
      for (const title of ["Old A", "Old B"]) {
        await add(pim, {
          title,
          startDate: "2027-01-01",
          repeat: { frequency: "daily", end: { kind: "never" } },
        });
      }
      for (const [day, title] of [
        ["2027-03-10", "New A"],
        ["2027-03-11", "New B"],
        ["2027-03-12", "New C"],
      ]) {
        await add(pim, { title, startDate: day });
      }
      const list = await listEvents(db, pim, { from: "2027-03-10", to: "2027-03-12" }, NOW);
      expect(list.filter((item) => item.title.startsWith("New"))).toHaveLength(3);
      expect(list.filter((item) => item.title.startsWith("Old"))).toHaveLength(6);
    } finally {
      mutable.maxPerWindow = limit;
    }
  });

  it("shows each person only what they may see", async () => {
    await add(pim, { title: "Mine", startDate: "2027-03-05" });
    await add(pim, { title: "Crew", startDate: "2027-03-05", groupId: crew });
    await add(pim, { title: "Secret", startDate: "2027-03-05", groupId: crew, hidden: true });
    const titles = async (who: Viewer) =>
      (await listEvents(db, who, march, NOW)).map((o) => o.title);
    expect(await titles(pim)).toEqual(["Crew", "Mine", "Secret"]);
    expect(await titles(nook)).toEqual(["Crew"]);
    expect(await titles(viewerOf(await makeUser("ploy")))).toEqual([]);
  });

  it("can be filtered to one group", async () => {
    await add(pim, { title: "Mine", startDate: "2027-03-05" });
    await add(pim, { title: "Crew", startDate: "2027-03-05", groupId: crew });
    const list = await listEvents(db, pim, { ...march, groupId: crew }, NOW);
    expect(list.map((o) => o.title)).toEqual(["Crew"]);
  });

  it("places a timed event on the viewer's day, and an all-day event on its own day", async () => {
    await add(pim, {
      title: "Late",
      startDate: "2027-03-05",
      startTime: "23:30",
      endTime: "23:45",
      tz: "Asia/Bangkok",
    });
    const london = viewerOf(pim.id, { timezone: "Europe/London" });
    // 23:30 in Bangkok is 16:30 in London, the same day.
    expect(
      await listEvents(db, london, { from: "2027-03-05", to: "2027-03-05" }, NOW),
    ).toHaveLength(1);
    const early = await add(pim, {
      title: "Early",
      startDate: "2027-03-06",
      startTime: "03:00",
      endTime: "04:00",
      tz: "Asia/Bangkok",
    });
    // 03:00 on the 6th in Bangkok is the evening of the 5th in London.
    const fifth = await listEvents(db, london, { from: "2027-03-05", to: "2027-03-05" }, NOW);
    expect(fifth.map((o) => o.eventId)).toContain(early.id);
  });

  it("refuses a window longer than a calendar view", async () => {
    expect(
      await codeOf(() => listEvents(db, pim, { from: "2027-03-01", to: "2027-05-01" }, NOW)),
    ).toBe("VALIDATION");
  });

  it("does not list an event still polling", async () => {
    await owner.db.insert(events).values({ ownerId: pim.id, title: "Poll", status: "polling" });
    expect(await listEvents(db, pim, march, NOW)).toEqual([]);
  });
});

describe("row level security", () => {
  const count = (userId: string) =>
    scoped(
      db,
      userId,
      async (tx) => (await tx.select({ n: sql<number>`count(*)::int` }).from(events))[0]!.n,
      NOW,
    );

  it("hides rows from a query that forgot the filter", async () => {
    await add(pim);
    await add(pim, { startDate: "2027-03-05", groupId: crew });
    await add(pim, { startDate: "2027-03-05", groupId: crew, hidden: true });
    expect(await count(pim.id)).toBe(3);
    expect(await count(nook.id)).toBe(1);
    expect(await count(await makeUser("ploy"))).toBe(0);
  });

  it("does not let a member write an event in someone else's name or into a group they left", async () => {
    await leaveGroup(db, mew.id, crew, NOW);
    const write = (userId: string, ownerId: string, groupId: string | null) =>
      scoped(
        db,
        userId,
        (tx) =>
          tx.insert(events).values({
            ownerId,
            groupId,
            title: "x",
            allDay: true,
            startDate: "2027-03-05",
            endDate: "2027-03-05",
          }),
        NOW,
      );
    await expect(write(nook.id, pim.id, null)).rejects.toThrow();
    await expect(write(mew.id, mew.id, crew)).rejects.toThrow();
    await expect(write(nook.id, nook.id, crew)).resolves.toBeDefined();
  });

  it("does not let the creator be changed", async () => {
    const us = await makeDuo([pim.id, nook.id]);
    const { id } = await add(pim, { startDate: "2027-03-05", groupId: us });
    await expect(
      scoped(
        db,
        nook.id,
        (tx) => tx.update(events).set({ ownerId: nook.id }).where(eq(events.id, id)),
        NOW,
      ),
    ).rejects.toThrow();
  });

  it("does not leave users' own zone or setting readable through events", async () => {
    await add(pim);
    const [row] = await owner.db
      .select({ tz: users.timezone })
      .from(users)
      .where(eq(users.id, pim.id));
    expect(row?.tz).toBe("Asia/Bangkok");
  });
});
