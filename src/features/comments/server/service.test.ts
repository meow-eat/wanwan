import { and, eq, sql } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { config } from "@/config";
import { getDb } from "@/db/client";
import { eventComments, events, groupMembers, groups } from "@/db/schema";
import { scoped } from "@/db/scope";
import { createEventSchema, updateEventSchema } from "@/features/events/schema";
import { createEvent, getEvent, updateEvent } from "@/features/events/server/service";
import { deleteGroup, leaveGroup } from "@/features/groups/server/service";
import { clearCrew, makeDuo, makeGroup, makeUser, MARCH_1, seedCrew } from "@/test/groups";
import { codeOf, viewerOf } from "@/test/helpers";
import { owner } from "@/test/owner-db";

import { addComment, deleteComment, getThread, listComments } from "./service";

const db = getDb();
const NOW = MARCH_1;

let pim: string;
let nook: string;
let mew: string;
let crew: string;

beforeEach(async () => {
  ({ pim, nook, mew, crew } = await seedCrew());
});

afterAll(clearCrew);

const input = (extra: object) => ({
  title: "Hotpot",
  groupId: crew,
  startDate: "2027-03-05",
  ...extra,
});
const add = async (extra: object = {}) =>
  (await createEvent(db, viewerOf(pim), createEventSchema.parse(input(extra)), NOW)).id;
const change = async (id: string, extra: object) => {
  const { updatedAt } = await getEvent(db, viewerOf(pim), id, NOW);
  const data = updateEventSchema.parse(input({ ...extra, updatedAt }));
  await updateEvent(db, viewerOf(pim), id, data, NOW);
};
const say = (who: string, id: string, body: string, groupId = crew) =>
  addComment(db, who, id, { body, groupId }, NOW);
const read = async (who: string, id: string) =>
  (await listComments(db, who, id, NOW)).comments.map((c) => [c.nickname, c.body]);

describe("comments on a group event", () => {
  it("are read oldest first, and marked as yours", async () => {
    const id = await add();
    await say(pim, id, "I will book a table");
    await say(nook, id, "19:30?");

    expect(await read(mew, id)).toEqual([
      ["pim", "I will book a table"],
      ["nook", "19:30?"],
    ]);
    const { comments } = await listComments(db, nook, id, NOW);
    expect(comments.map((c) => c.mine)).toEqual([false, true]);
  });

  it("work in a duo", async () => {
    const us = await makeDuo([pim, nook]);
    const id = await add({ groupId: us });
    await say(nook, id, "ok", us);
    expect(await read(pim, id)).toEqual([["nook", "ok"]]);
  });

  it("do not exist on personal or Hidden events", async () => {
    for (const extra of [{ groupId: null }, { hidden: true }]) {
      const id = await add(extra);
      expect(await getThread(db, pim, id, NOW)).toBeNull();
      expect(await codeOf(() => say(pim, id, "hi"))).toBe("NOT_FOUND");
    }
  });

  it("come in pages, newest page first, with the total", async () => {
    const id = await add();
    const all = config.comment.pageSize + 2;
    for (let n = 1; n <= all; n++) await say(pim, id, `${n}`);

    const newest = await listComments(db, pim, id, NOW);
    expect(newest.total).toBe(all);
    expect(newest.comments).toHaveLength(config.comment.pageSize);
    expect(newest.comments[0]!.body).toBe("3");
    const older = await listComments(db, pim, id, NOW, newest.nextCursor!);
    expect(older.comments.map((c) => c.body)).toEqual(["1", "2"]);
    expect(older.nextCursor).toBeNull();
  });
});

describe("deleting a comment", () => {
  const first = async (id: string) => (await listComments(db, pim, id, NOW)).comments[0]!.id;

  it("is for its author only, and keeps the row", async () => {
    const id = await add();
    await say(nook, id, "hi");
    const comment = await first(id);

    expect(await codeOf(() => deleteComment(db, pim, comment, NOW))).toBe("NOT_OWNER");
    await deleteComment(db, nook, comment, NOW);
    expect(await listComments(db, pim, id, NOW)).toMatchObject({ comments: [], total: 0 });
    expect(await owner.db.select().from(eventComments)).toMatchObject([{ deletedAt: NOW }]);
    expect(await codeOf(() => deleteComment(db, nook, comment, NOW))).toBe("NOT_FOUND");
  });

  it("is a 404 for outsiders and for members who left, whose words stay", async () => {
    const id = await add();
    await say(nook, id, "hi");
    const comment = await first(id);
    await leaveGroup(db, nook, crew, NOW);

    for (const who of [nook, await makeUser("outsider")]) {
      expect(await codeOf(() => listComments(db, who, id, NOW))).toBe("NOT_FOUND");
      expect(await codeOf(() => say(who, id, "again"))).toBe("NOT_FOUND");
      expect(await codeOf(() => deleteComment(db, who, comment, NOW))).toBe("NOT_FOUND");
    }
    expect(await read(mew, id)).toEqual([["nook", "hi"]]);
  });

  it("and adding one are refused once the group is deleted", async () => {
    const id = await add();
    await say(nook, id, "hi");
    const comment = await first(id);
    await deleteGroup(db, pim, crew, NOW);

    expect(await listComments(db, nook, id, NOW)).toMatchObject({ closed: true, total: 1 });
    expect(await codeOf(() => say(nook, id, "bye"))).toBe("GROUP_ARCHIVED");
    expect(await codeOf(() => deleteComment(db, nook, comment, NOW))).toBe("GROUP_ARCHIVED");
  });
});

describe("comments when an event moves", () => {
  it("stay with the group they were written in", async () => {
    const other = await makeGroup("Other", [pim, mew]);
    const id = await add();
    await say(nook, id, "secret of the crew");
    const [comment] = (await listComments(db, nook, id, NOW)).comments;

    await change(id, { groupId: other });
    expect(await read(mew, id)).toEqual([]);
    expect(await codeOf(() => deleteComment(db, mew, comment!.id, NOW))).toBe("NOT_FOUND");

    await change(id, { groupId: crew });
    expect(await read(mew, id)).toEqual([["nook", "secret of the crew"]]);
  });

  it("are refused from a page opened before the move", async () => {
    const other = await makeGroup("Other", [pim, nook]);
    const id = await add();
    await change(id, { groupId: other });

    expect(await codeOf(() => say(nook, id, "for the crew"))).toBe("CONFLICT");
    expect(await owner.db.select().from(eventComments)).toEqual([]);
  });

  it("are a 404 when the event is being hidden", async () => {
    const id = await add();
    let saying: Promise<unknown> = Promise.resolve();
    await owner.db.transaction(async (tx) => {
      await tx.update(events).set({ hidden: true }).where(eq(events.id, id));
      saying = codeOf(() => say(nook, id, "hi"));
      await tx.execute(sql`select pg_sleep(0.5)`);
    });

    expect(await saying).toBe("NOT_FOUND");
    expect(await owner.db.select().from(eventComments)).toEqual([]);
  });

  it("answer with the thread the comment went to, not the one read before the lock", async () => {
    const other = await makeGroup("Other", [pim, nook]);
    const id = await add();
    let saying: ReturnType<typeof say> | undefined;
    await owner.db.transaction(async (tx) => {
      await tx.update(events).set({ groupId: other }).where(eq(events.id, id));
      saying = say(nook, id, "hi", other);
      await tx.execute(sql`select pg_sleep(0.5)`);
    });

    expect((await saying!).comments.map((c) => c.body)).toEqual(["hi"]);
  });

  it("are refused while the event is being moved", async () => {
    const other = await makeGroup("Other", [pim, nook]);
    const id = await add();
    let saying: Promise<unknown> = Promise.resolve();
    await owner.db.transaction(async (tx) => {
      await tx.update(events).set({ groupId: other }).where(eq(events.id, id));
      saying = codeOf(() => say(nook, id, "hi"));
      await tx.execute(sql`select pg_sleep(0.5)`);
    });

    expect(await saying).toBe("CONFLICT");
    expect(await owner.db.select().from(eventComments)).toEqual([]);
  });
});

describe("a comment sent while the writer is losing the group", () => {
  // Locks in the order `app_leave_group` does, and sends while that change is still open.
  it.each(["the writer is leaving", "the group is being deleted"])(
    "is a 404 when %s",
    async (change) => {
      const id = await add();
      const deleting = change === "the group is being deleted";
      const gone = deleting
        ? eq(groupMembers.groupId, crew)
        : and(eq(groupMembers.groupId, crew), eq(groupMembers.userId, nook));
      let saying: Promise<unknown> = Promise.resolve();
      await owner.db.transaction(async (tx) => {
        await tx.select().from(groups).where(eq(groups.id, crew)).for("update");
        await tx.select().from(groupMembers).where(gone).for("update");
        saying = codeOf(() => say(nook, id, "hi"));
        await tx.execute(sql`select pg_sleep(0.5)`);
        if (deleting) {
          await tx
            .update(groups)
            .set({ status: "archived", archivedAt: NOW })
            .where(eq(groups.id, crew));
        }
        await tx.update(groupMembers).set({ leftAt: NOW, leftWithGroup: deleting }).where(gone);
      });

      expect(await saying).toBe("NOT_FOUND");
      expect(await owner.db.select().from(eventComments)).toEqual([]);
    },
  );
});

describe("the database policies on comments", () => {
  const insert = (as: string, eventId: string, userId: string, groupId = crew) =>
    scoped(
      db,
      as,
      (tx) => tx.insert(eventComments).values({ eventId, groupId, userId, body: "x" }),
      NOW,
    );
  const readAll = (as: string) => scoped(db, as, (tx) => tx.select().from(eventComments), NOW);

  it("lets nobody write as someone else, for another group, or from outside", async () => {
    const id = await add();
    const outsider = await makeUser("outsider");
    const other = await makeGroup("Other", [nook]);
    await expect(insert(nook, id, mew)).rejects.toThrow();
    await expect(insert(nook, id, nook, other)).rejects.toThrow();
    await expect(insert(outsider, id, outsider)).rejects.toThrow();
  });

  it("shows nothing to outsiders and never lets a body change", async () => {
    const id = await add();
    await say(nook, id, "hi");
    expect(await readAll(mew)).toHaveLength(1);
    expect(await readAll(await makeUser("outsider"))).toEqual([]);
    await expect(
      scoped(db, nook, (tx) => tx.update(eventComments).set({ body: "no" }), NOW),
    ).rejects.toThrow();
    await scoped(db, mew, (tx) => tx.update(eventComments).set({ deletedAt: NOW }), NOW);
    expect(await readAll(pim)).toMatchObject([{ deletedAt: null }]);
  });
});
