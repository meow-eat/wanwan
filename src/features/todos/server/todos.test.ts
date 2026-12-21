import { asc, eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { config } from "@/config";
import { getDb } from "@/db/client";
import { todos } from "@/db/schema";
import { scoped } from "@/db/scope";
import { carryOverUpdates } from "@/domain/todo-carry-over";
import { clearCrew, makeUser, MARCH_1 } from "@/test/groups";
import { codeOf, viewerOf } from "@/test/helpers";
import { owner } from "@/test/owner-db";

import { createTodoSchema, reorderTodosSchema, updateTodoSchema } from "../schema";
import {
  createTodo,
  deleteTodo,
  getTodo,
  listTodos,
  reorderTodos,
  type TodoViewer,
  updateTodo,
} from "./service";

const db = getDb();
/** 17:00 in Bangkok on this day. */
const NOW = MARCH_1;
const TODAY = "2027-03-01";
const NO_SUCH_ID = "00000000-0000-4000-8000-000000000000";

let pim: TodoViewer;
let mew: TodoViewer;

beforeEach(async () => {
  await clearCrew();
  [pim, mew] = [viewerOf(await makeUser("pim")), viewerOf(await makeUser("mew"))] as [
    TodoViewer,
    TodoViewer,
  ];
});

afterAll(clearCrew);

const add = (who: TodoViewer, title: string, date = TODAY) =>
  createTodo(db, who, createTodoSchema.parse({ title, date }), NOW);
const list = (who: TodoViewer, date = TODAY, now = NOW) => listTodos(db, who, date, now);
const titles = async (who: TodoViewer, date = TODAY) =>
  (await list(who, date)).map((todo) => todo.title);

/** A to-do as it was left earlier: written past the service, so its date and tick can be set. */
async function seed(
  who: TodoViewer,
  title: string,
  date: string,
  extra: Partial<typeof todos.$inferInsert> = {},
) {
  const [row] = await owner.db
    .insert(todos)
    .values({ userId: who.id, title, date, ...extra })
    .returning({ id: todos.id });
  return row!.id;
}

describe("carrying unfinished to-dos to today", () => {
  it("moves a to-do from 3 days ago to today with the number of days late", async () => {
    await seed(pim, "Call the landlord", "2027-02-26");
    expect(await list(pim)).toMatchObject([
      { title: "Call the landlord", date: TODAY, carriedDays: 3, done: false },
    ]);
  });

  it("does not carry it again, or change the days, when Today opens twice", async () => {
    await seed(pim, "Call the landlord", "2027-02-26");
    await list(pim);
    expect(await list(pim)).toMatchObject([{ carriedDays: 3 }]);
  });

  it("counts from the first planned day after a second move", async () => {
    await seed(pim, "Call the landlord", "2027-02-27");
    await list(pim);
    const tomorrow = new Date(NOW.getTime() + 24 * 60 * 60 * 1000);
    expect(await list(pim, "2027-03-02", tomorrow)).toMatchObject([{ carriedDays: 3 }]);
  });

  it("leaves ticked, future and other people's to-dos alone", async () => {
    await seed(pim, "Done", "2027-02-26", { doneAt: new Date("2027-02-26T05:00:00Z") });
    await seed(pim, "Later", "2027-03-05");
    await seed(mew, "Mew's", "2027-02-26");
    expect(await titles(pim)).toEqual([]);
    expect(await titles(pim, "2027-03-05")).toEqual(["Later"]);
    expect(await titles(pim, "2027-02-26")).toEqual(["Done"]);
    // Opening Today for Pim did not touch Mew's.
    expect(await titles(mew, "2027-02-26")).toEqual(["Mew's"]);
  });

  it("does not carry when another day is opened", async () => {
    await seed(pim, "Old", "2027-02-26");
    await list(pim, "2027-03-02");
    expect(await titles(pim, "2027-02-26")).toEqual(["Old"]);
  });

  it("agrees with the rule in src/domain", async () => {
    const rows = [
      { title: "a", date: "2027-02-20", carriedDays: 0 },
      { title: "b", date: "2027-02-27", carriedDays: 2 },
      { title: "c", date: "2027-03-01", carriedDays: 0 },
      { title: "d", date: "2027-02-25", carriedDays: 0, doneAt: new Date("2027-02-25T05:00:00Z") },
    ];
    const ids = new Map<string, string>();
    for (const { title, ...rest } of rows) ids.set(await seed(pim, title, rest.date, rest), title);
    const expected = carryOverUpdates(
      [...ids].map(([id, title]) => {
        const row = rows.find((r) => r.title === title)!;
        return { id, date: row.date, doneAt: row.doneAt ?? null, carriedDays: row.carriedDays };
      }),
      TODAY,
    );
    await list(pim);
    const after = await owner.db.select().from(todos).where(eq(todos.userId, pim.id));
    for (const { id, date, carriedDays } of expected) {
      expect(after.find((row) => row.id === id)).toMatchObject({ date, carriedDays });
    }
    expect(after.find((row) => row.title === "d")).toMatchObject({ date: "2027-02-25" });
  });

  it("takes today from the person's time zone", async () => {
    // 12:00Z is already the next day in Auckland, while it is still 1 March in Bangkok.
    const lateNow = new Date("2027-03-01T12:00:00Z");
    const kiwi = viewerOf(pim.id, { timezone: "Pacific/Auckland" });
    await seed(pim, "Old", "2027-03-01");
    expect(await listTodos(db, kiwi, "2027-03-02", lateNow)).toMatchObject([
      { date: "2027-03-02", carriedDays: 1 },
    ]);
  });

  it("carries unticked to-dos past the limit, which only stops adding", async () => {
    await owner.db.insert(todos).values(
      Array.from({ length: config.todo.maxPerDay - 5 }, (_, i) => ({
        userId: pim.id,
        title: `t${i}`,
        date: TODAY,
      })),
    );
    await owner.db.insert(todos).values(
      Array.from({ length: 20 }, (_, i) => ({
        userId: pim.id,
        title: `old${i}`,
        date: "2027-02-27",
      })),
    );
    expect(await list(pim)).toHaveLength(config.todo.maxPerDay + 15);
    expect(await codeOf(() => add(pim, "one more"))).toBe("TODO_LIMIT");
  });

  it("can still be reordered when carry-over put more than the limit on the day", async () => {
    await owner.db.insert(todos).values(
      Array.from({ length: config.todo.maxPerDay + 15 }, (_, i) => ({
        userId: pim.id,
        title: `t${i}`,
        date: "2027-02-27",
      })),
    );
    const ids = (await list(pim)).map((todo) => todo.id).reverse();
    const input = reorderTodosSchema.parse({ date: TODAY, ids });
    const saved = await reorderTodos(db, pim, input, NOW);
    expect(saved.map((todo) => todo.id)).toEqual(ids);
  });
});

describe("adding", () => {
  it("puts a new to-do at the bottom of its day", async () => {
    await add(pim, "first");
    await add(pim, "second");
    await add(pim, "other day", "2027-03-05");
    expect(await titles(pim)).toEqual(["first", "second"]);
    expect(await titles(pim, "2027-03-05")).toEqual(["other day"]);
  });

  it("refuses the 101st to-do on a day with a clear error, and allows it on another day", async () => {
    await owner.db.insert(todos).values(
      Array.from({ length: config.todo.maxPerDay }, (_, i) => ({
        userId: pim.id,
        title: `t${i}`,
        date: TODAY,
      })),
    );
    expect(await codeOf(() => add(pim, "one more"))).toBe("TODO_LIMIT");
    expect(await codeOf(() => add(pim, "tomorrow", "2027-03-02"))).toBe("OK");
  });

  it("cannot pass the limit with two requests at once", async () => {
    await owner.db.insert(todos).values(
      Array.from({ length: config.todo.maxPerDay - 1 }, (_, i) => ({
        userId: pim.id,
        title: `t${i}`,
        date: TODAY,
      })),
    );
    const codes = await Promise.all([codeOf(() => add(pim, "a")), codeOf(() => add(pim, "b"))]);
    expect(codes.sort()).toEqual(["OK", "TODO_LIMIT"]);
  });

  it("checks the title and day before anything is saved", () => {
    expect(createTodoSchema.safeParse({ title: "   ", date: TODAY }).success).toBe(false);
    expect(createTodoSchema.safeParse({ title: "ok", date: "2027-02-30" }).success).toBe(false);
    expect(
      createTodoSchema.safeParse({ title: "ก".repeat(config.todo.titleMax), date: TODAY }).success,
    ).toBe(true);
    expect(
      createTodoSchema.safeParse({ title: "ก".repeat(config.todo.titleMax + 1), date: TODAY })
        .success,
    ).toBe(false);
    expect(updateTodoSchema.safeParse({}).success).toBe(false);
  });
});

describe("ticking, editing and deleting", () => {
  it("ticks and unticks, and an unticked old to-do is carried at the next Today", async () => {
    const todo = await add(pim, "Read");
    const ticked = await updateTodo(db, pim, todo.id, { done: true }, NOW);
    expect(ticked.done).toBe(true);
    // Ticking twice changes nothing.
    expect((await updateTodo(db, pim, todo.id, { done: true }, NOW)).done).toBe(true);
    expect((await updateTodo(db, pim, todo.id, { done: false }, NOW)).done).toBe(false);
  });

  it("keeps the time of the first tick when it is ticked again", async () => {
    const todo = await add(pim, "Read");
    const first = new Date("2027-03-01T08:00:00Z");
    await updateTodo(db, pim, todo.id, { done: true }, first);
    await updateTodo(db, pim, todo.id, { done: true }, NOW);
    const [row] = await owner.db.select().from(todos).where(eq(todos.id, todo.id));
    expect(row?.doneAt).toEqual(first);
  });

  it("brings a ticked to-do from an old day back to Today when it is unticked", async () => {
    const id = await seed(pim, "Old", "2027-02-26", { doneAt: new Date("2027-02-26T05:00:00Z") });
    await list(pim);
    await updateTodo(db, pim, id, { done: false }, NOW);
    expect(await list(pim)).toMatchObject([{ title: "Old", date: TODAY, carriedDays: 3 }]);
  });

  it("changes the title and moves it to another day, at the bottom of that day", async () => {
    await add(pim, "stays", "2027-03-05");
    const todo = await add(pim, "Read");
    const changed = await updateTodo(
      db,
      pim,
      todo.id,
      { title: "Read ch. 3", date: "2027-03-05" },
      NOW,
    );
    expect(changed).toMatchObject({ title: "Read ch. 3", date: "2027-03-05" });
    expect(await titles(pim, "2027-03-05")).toEqual(["stays", "Read ch. 3"]);
  });

  it("starts the days-ago count again when it is moved to another day", async () => {
    await seed(pim, "Call the landlord", "2027-02-26");
    const [carried] = await list(pim);
    expect(carried).toMatchObject({ carriedDays: 3 });
    const moved = await updateTodo(db, pim, carried!.id, { date: "2027-03-09" }, NOW);
    expect(moved).toMatchObject({ date: "2027-03-09", carriedDays: 0 });
  });

  it("will not move a to-do into a full day", async () => {
    await owner.db.insert(todos).values(
      Array.from({ length: config.todo.maxPerDay }, (_, i) => ({
        userId: pim.id,
        title: `t${i}`,
        date: "2027-03-05",
      })),
    );
    const todo = await add(pim, "Read");
    expect(await codeOf(() => updateTodo(db, pim, todo.id, { date: "2027-03-05" }, NOW))).toBe(
      "TODO_LIMIT",
    );
    expect(await titles(pim)).toEqual(["Read"]);
  });

  it("deletes it", async () => {
    const todo = await add(pim, "Read");
    await deleteTodo(db, pim, todo.id, NOW);
    expect(await titles(pim)).toEqual([]);
    expect(await codeOf(() => deleteTodo(db, pim, todo.id, NOW))).toBe("NOT_FOUND");
  });
});

describe("ordering", () => {
  it("saves the order that was dragged", async () => {
    const [a, b, c] = [await add(pim, "a"), await add(pim, "b"), await add(pim, "c")];
    const input = reorderTodosSchema.parse({ date: TODAY, ids: [c!.id, a!.id, b!.id] });
    expect((await reorderTodos(db, pim, input, NOW)).map((todo) => todo.title)).toEqual([
      "c",
      "a",
      "b",
    ]);
    expect(await titles(pim)).toEqual(["c", "a", "b"]);
  });

  it("refuses a list that is out of date, and a list with someone else's to-do", async () => {
    const a = await add(pim, "a");
    await add(pim, "b");
    const theirs = await add(mew, "theirs");
    const short = reorderTodosSchema.parse({ date: TODAY, ids: [a.id] });
    const stolen = reorderTodosSchema.parse({ date: TODAY, ids: [a.id, theirs.id] });
    expect(await codeOf(() => reorderTodos(db, pim, short, NOW))).toBe("CONFLICT");
    expect(await codeOf(() => reorderTodos(db, pim, stolen, NOW))).toBe("CONFLICT");
    expect(await titles(mew)).toEqual(["theirs"]);
  });

  it("does not accept the same id twice", () => {
    const id = NO_SUCH_ID;
    expect(reorderTodosSchema.safeParse({ date: TODAY, ids: [id, id] }).success).toBe(false);
  });
});

describe("who can see a to-do", () => {
  it("is 404 for another person, whatever they try", async () => {
    const todo = await add(pim, "Private");
    expect(await codeOf(() => getTodo(db, mew, todo.id, NOW))).toBe("NOT_FOUND");
    expect(await codeOf(() => updateTodo(db, mew, todo.id, { title: "mine now" }, NOW))).toBe(
      "NOT_FOUND",
    );
    expect(await codeOf(() => updateTodo(db, mew, todo.id, { done: true }, NOW))).toBe("NOT_FOUND");
    expect(await codeOf(() => deleteTodo(db, mew, todo.id, NOW))).toBe("NOT_FOUND");
    expect(await codeOf(() => getTodo(db, mew, "not-an-id", NOW))).toBe("NOT_FOUND");
    expect(await codeOf(() => getTodo(db, pim, NO_SUCH_ID, NOW))).toBe("NOT_FOUND");
    expect(await titles(mew)).toEqual([]);
    expect(await titles(pim)).toEqual(["Private"]);
  });

  it("is hidden by the database itself, even from a query that forgets to filter", async () => {
    await add(pim, "Private");
    const seen = await scoped(db, mew.id, (tx) => tx.select().from(todos), NOW);
    expect(seen).toEqual([]);
  });

  it("cannot be written for, or handed to, someone else even with a raw query", async () => {
    const todo = await add(pim, "Private");
    const insert = scoped(
      db,
      mew.id,
      (tx) => tx.insert(todos).values({ userId: pim.id, title: "planted", date: TODAY }),
      NOW,
    );
    await expect(insert).rejects.toThrow();
    const give = await scoped(
      db,
      pim.id,
      (tx) => tx.update(todos).set({ userId: mew.id }).where(eq(todos.id, todo.id)).returning(),
      NOW,
    ).catch(() => "refused");
    expect(give).toBe("refused");
    const rows = await owner.db.select().from(todos).orderBy(asc(todos.title));
    expect(rows.map((row) => [row.title, row.userId])).toEqual([["Private", pim.id]]);
  });
});
