import { eq, sql } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { config } from "@/config";
import { getDb } from "@/db/client";
import { planDays, plans, planSkips, planTasks, todos } from "@/db/schema";
import { scoped } from "@/db/scope";
import { createTodo, deleteTodo, listTodos, updateTodo } from "@/features/todos/server/service";
import { countQueries } from "@/test/count-queries";
import { clearCrew, makeUser, MARCH_1 } from "@/test/groups";
import { codeOf, viewerOf } from "@/test/helpers";
import { owner } from "@/test/owner-db";

import { createPlanSchema, updatePlanSchema } from "../schema";
import { applyPlan, previewPlan } from "./apply";
import * as repo from "./repository";
import { createPlan, deletePlan, getPlan, listPlans, type PlanViewer, updatePlan } from "./service";

const db = getDb();
/** Monday 1 March 2027, 17:00 in Bangkok. */
const NOW = MARCH_1;
const TODAY = "2027-03-01";
const DAY = 24 * 60 * 60 * 1000;
const later = (days: number) => new Date(NOW.getTime() + days * DAY);

let pim: PlanViewer;
let mew: PlanViewer;

beforeEach(async () => {
  await clearCrew();
  pim = viewerOf(await makeUser("pim"));
  mew = viewerOf(await makeUser("mew"));
});

afterAll(clearCrew);

const read = { title: "Read", mode: "weekdays", weekdays: [1, 3, 5] };
const input = (over: object = {}) =>
  createPlanSchema.parse({
    title: "Study plan",
    startDate: TODAY,
    endDate: "2027-03-28",
    tasks: [read],
    ...over,
  });
const make = (who = pim, over: object = {}) => createPlan(db, who, input(over), NOW);
const get = (id: string, who = pim, now = NOW) => getPlan(db, who, id, now);
const apply = (id: string, who = pim, now = NOW) => applyPlan(db, who, id, now);

async function edit(id: string, changes: object, now = NOW) {
  const { updatedAt } = await get(id);
  return updatePlan(db, pim, id, updatePlanSchema.parse({ ...changes, updatedAt }), now);
}

async function applied(over: object = {}) {
  const plan = await make(pim, over);
  await apply(plan.id);
  return get(plan.id);
}

const rows = () => owner.db.select().from(todos).orderBy(todos.date, todos.sort);
const onDay = (date: string, now = NOW) => listTodos(db, pim, date, now);

describe("creating and applying", () => {
  it("makes 12 to-dos for Mon, Wed and Fri over 4 weeks", async () => {
    const plan = await make();
    expect(plan.notApplied).toBe(true);
    expect(await apply(plan.id)).toEqual({ create: 12, change: 0, remove: 0 });
    expect(await rows()).toHaveLength(12);
    expect(await get(plan.id)).toMatchObject({
      notApplied: false,
      progress: { done: 0, total: 12 },
      upcoming: 12,
    });
  });

  it("previews the same numbers and writes nothing", async () => {
    const plan = await make();
    const preview = await previewPlan(db, pim, plan.id, NOW);
    expect(preview).toMatchObject({ create: 12, change: 0, remove: 0, days: 12 });
    expect(preview.firstDays[0]).toEqual({
      date: TODAY,
      items: [{ title: "Read", removed: false }],
    });
    expect(await rows()).toEqual([]);
  });

  it("shows the plan and the task detail on the to-do", async () => {
    const plan = await applied({ tasks: [{ ...read, detail: "3 lines" }] });
    expect((await onDay(TODAY))[0]).toMatchObject({
      title: "Read",
      detail: "3 lines",
      plan: { id: plan.id, title: "Study plan" },
    });
  });

  it("puts plan to-dos under the ones already on the day", async () => {
    await createTodo(db, pim, { title: "Mine", date: TODAY }, NOW);
    await applied();
    expect((await onDay(TODAY)).map((t) => t.title)).toEqual(["Mine", "Read"]);
  });

  it("names a day-by-day to-do after the text written for the day", async () => {
    await applied({
      mode: "day_by_day",
      dayWeekdays: [1, 2],
      tasks: [],
      days: [
        { date: TODAY, title: "Read ch. 3" },
        { date: "2027-03-03", title: "A Wednesday, not picked" },
      ],
    });
    expect((await rows()).map((t) => t.title)).toEqual(["Read ch. 3"]);
  });

  it("applies twice at once without making anything twice", async () => {
    const plan = await make();
    await Promise.all([apply(plan.id), apply(plan.id)]);
    expect(await rows()).toHaveLength(12);
  });
});

describe("previewing an edit", () => {
  it("shows what goes away and what was edited by hand", async () => {
    const plan = await applied();
    const [monday] = await rows();
    await updateTodo(db, pim, monday!.id, { title: "Mine" }, NOW);
    await edit(plan.id, { tasks: [] });
    const preview = await previewPlan(db, pim, plan.id, NOW);
    expect(preview).toMatchObject({ create: 0, remove: 11, keptByHand: 1, problem: null });
    expect(preview.firstDays[0]!.items).toEqual([{ title: "Read", removed: true }]);
    // "What you will get" on the plan page lists nothing that is about to go.
    expect((await get(plan.id)).next).toEqual([]);
  });

  it("says which day is too full", async () => {
    await owner.db.insert(todos).values(
      Array.from({ length: config.todo.maxPerDay }, (_, i) => ({
        userId: pim.id,
        title: `${i}`,
        date: "2027-03-03",
      })),
    );
    const plan = await make();
    expect((await previewPlan(db, pim, plan.id, NOW)).problem).toEqual({
      code: "TODO_LIMIT",
      date: "2027-03-03",
    });
    expect((await get(plan.id)).next[0]!.date).toBe(TODAY);
  });
});

describe("editing a plan and applying again", () => {
  it("changes unticked to-dos from today on and leaves the others", async () => {
    const plan = await applied();
    const [monday, wednesday] = await rows();
    await updateTodo(db, pim, wednesday!.id, { done: true }, NOW);
    const task = { ...read, id: plan.tasks[0]!.id, title: "Read more" };
    expect((await edit(plan.id, { tasks: [task] })).notApplied).toBe(true);

    expect(await apply(plan.id)).toEqual({ create: 0, change: 11, remove: 0 });
    const after = await rows();
    expect(after.find((t) => t.id === monday!.id)!.title).toBe("Read more");
    expect(after.find((t) => t.id === wednesday!.id)!.title).toBe("Read");
  });

  it("does not bring back a deleted to-do", async () => {
    const plan = await applied();
    const [monday] = await rows();
    await deleteTodo(db, pim, monday!.id, NOW);
    expect(await apply(plan.id)).toEqual({ create: 0, change: 0, remove: 0 });
    expect(await rows()).toHaveLength(11);
  });

  it("makes a deleted day again once its text is written anew", async () => {
    const days = [{ date: TODAY, title: "Ch. 1" }];
    const plan = await applied({ mode: "day_by_day", tasks: [], days });
    await deleteTodo(db, pim, (await rows())[0]!.id, NOW);
    // Saving the same text again is not writing it anew.
    await edit(plan.id, { days });
    await apply(plan.id);
    expect(await rows()).toEqual([]);

    await edit(plan.id, { days: [{ date: TODAY, title: "Ch. 2" }] });
    await apply(plan.id);
    expect((await rows()).map((t) => t.title)).toEqual(["Ch. 2"]);
  });

  it("detaches a moved to-do and does not refill its day", async () => {
    const plan = await applied();
    const [monday] = await rows();
    await updateTodo(db, pim, monday!.id, { date: "2027-03-02" }, NOW);
    expect(await apply(plan.id)).toEqual({ create: 0, change: 0, remove: 0 });
    expect(await rows()).toHaveLength(12);
    expect((await get(plan.id)).editedByHand).toBe(1);
  });

  it("does not detach a to-do that is only ticked", async () => {
    await applied();
    const [monday] = await rows();
    await updateTodo(db, pim, monday!.id, { done: true }, NOW);
    expect((await rows())[0]!.detached).toBe(false);
  });

  it("leaves a carried-over to-do alone and keeps the day's own", async () => {
    const plan = await applied({
      tasks: [{ title: "Walk", mode: "daily" }],
      endDate: "2027-03-05",
    });
    expect(await onDay("2027-03-02", later(1))).toHaveLength(2);
    await edit(
      plan.id,
      { tasks: [{ id: plan.tasks[0]!.id, title: "Run", mode: "daily" }] },
      later(1),
    );
    expect(await apply(plan.id, pim, later(1))).toEqual({ create: 0, change: 4, remove: 0 });
    expect((await onDay("2027-03-02", later(1))).map((t) => t.title).sort()).toEqual([
      "Run",
      "Walk",
    ]);
  });

  it("removes the upcoming to-dos of a deleted task", async () => {
    const plan = await applied();
    await edit(plan.id, { tasks: [] });
    expect(await apply(plan.id)).toEqual({ create: 0, change: 0, remove: 12 });
  });

  it("refuses a stale save", async () => {
    const plan = await make();
    const stale = updatePlanSchema.parse({ title: "Old", updatedAt: plan.updatedAt });
    await updatePlan(db, pim, plan.id, stale, later(1));
    expect(await codeOf(() => updatePlan(db, pim, plan.id, stale, later(2)))).toBe("CONFLICT");
  });
});

describe("a to-do that changes while Apply runs", () => {
  // Apply read these rows as untouched; the person ticked one and edited one before it wrote.
  it("is neither removed nor renamed", async () => {
    await applied();
    const [ticked, edited, untouched] = await rows();
    await updateTodo(db, pim, ticked!.id, { done: true }, NOW);
    await updateTodo(db, pim, edited!.id, { title: "Mine" }, NOW);
    const ids = [ticked!.id, edited!.id, untouched!.id];
    const renamed = ids.map((id) => ({ id, title: "Plan text", detail: null }));
    await scoped(db, pim.id, (tx) => repo.updatePlanTodos(tx, pim.id, renamed, NOW), NOW);
    expect((await rows()).slice(0, 3).map((t) => t.title)).toEqual(["Read", "Mine", "Plan text"]);
    await scoped(db, pim.id, (tx) => repo.deleteTodos(tx, pim.id, ids), NOW);
    expect((await rows()).slice(0, 2).map((t) => t.id)).toEqual([ticked!.id, edited!.id]);
    expect(await rows()).toHaveLength(11);
  });
});

describe("a failed apply", () => {
  it("undoes the changes it had already made", async () => {
    const plan = await applied();
    const task = { ...read, id: plan.tasks[0]!.id, title: "Renamed" };
    await edit(plan.id, { tasks: [task, { title: "boom", mode: "daily" }] });
    // The inserts run after the renames, so this fails half way.
    await owner.db.execute(sql`alter table todos add constraint no_boom check (title <> 'boom')`);
    try {
      await expect(apply(plan.id)).rejects.toThrow();
    } finally {
      await owner.db.execute(sql`alter table todos drop constraint no_boom`);
    }
    const after = await rows();
    expect(after).toHaveLength(12);
    expect(new Set(after.map((t) => t.title))).toEqual(new Set(["Read"]));
  });
});

describe("limits", () => {
  it("stops at the number of active plans, and archiving a finished one frees a place", async () => {
    const first = await make(pim, { tasks: [] });
    for (let i = 1; i < config.plan.maxActive; i++) await make(pim, { tasks: [] });
    expect(await codeOf(() => make(pim, { tasks: [] }))).toBe("PLAN_LIMIT");
    expect(await codeOf(() => edit(first.id, { status: "archived" }))).toBe("PLAN_NOT_FINISHED");

    await edit(first.id, { status: "archived" }, later(60));
    expect(await codeOf(() => make(pim, { tasks: [] }))).toBe("OK");
    expect(await codeOf(() => apply(first.id, pim, later(60)))).toBe("PLAN_ARCHIVED");
  });

  it("refuses a plan that would make more to-dos than allowed, and writes none", async () => {
    const tasks = Array.from({ length: 4 }, (_, i) => ({ title: `T${i}`, mode: "daily" }));
    const plan = await make(pim, { tasks, endDate: "2028-02-28" });
    expect(await previewPlan(db, pim, plan.id, NOW)).toMatchObject({
      problem: { code: "PLAN_TODO_LIMIT" },
    });
    expect(await codeOf(() => apply(plan.id))).toBe("PLAN_TODO_LIMIT");
    expect(await rows()).toEqual([]);
  });

  it("refuses when one day would be too full, and writes none", async () => {
    await owner.db.insert(todos).values(
      Array.from({ length: config.todo.maxPerDay }, (_, i) => ({
        userId: pim.id,
        title: `${i}`,
        date: "2027-03-03",
      })),
    );
    const plan = await make();
    expect(await codeOf(() => apply(plan.id))).toBe("TODO_LIMIT");
    expect(await rows()).toHaveLength(config.todo.maxPerDay);
  });

  it("refuses a range that is too long or backwards", async () => {
    expect(await codeOf(() => make(pim, { endDate: "2028-03-10" }))).toBe("VALIDATION");
    expect(await codeOf(() => make(pim, { endDate: "2027-02-01" }))).toBe("VALIDATION");
    expect(() => input({ tasks: Array.from({ length: 31 }, () => read) })).toThrow();
  });
});

describe("deleting a plan", () => {
  it("removes upcoming to-dos and keeps ticked ones", async () => {
    const plan = await applied();
    const [monday] = await rows();
    await updateTodo(db, pim, monday!.id, { done: true }, NOW);
    await deletePlan(db, pim, plan.id, false, NOW);
    expect(await rows()).toMatchObject([{ id: monday!.id, planId: null }]);
  });

  it("keeps them as normal to-dos when asked", async () => {
    const plan = await applied();
    await deletePlan(db, pim, plan.id, true, NOW);
    expect(await rows()).toHaveLength(12);
    expect((await onDay(TODAY))[0]!.plan).toBeNull();
  });
});

describe("privacy", () => {
  it("is a 404 for anyone else, on every call", async () => {
    const plan = await applied();
    const stale = updatePlanSchema.parse({ title: "Mine now", updatedAt: plan.updatedAt });
    const calls = [
      () => get(plan.id, mew),
      () => updatePlan(db, mew, plan.id, stale, NOW),
      () => previewPlan(db, mew, plan.id, NOW),
      () => apply(plan.id, mew),
      () => deletePlan(db, mew, plan.id, false, NOW),
    ];
    for (const call of calls) expect(await codeOf(call)).toBe("NOT_FOUND");
    expect((await listPlans(db, mew, { status: "active" }, NOW)).plans).toEqual([]);
  });

  it("does not let a plan take over another plan's task", async () => {
    const theirs = await make();
    const task = { ...read, id: theirs.tasks[0]!.id };
    expect(await codeOf(() => make(mew, { tasks: [task] }))).toBe("VALIDATION");
  });

  it("row level security hides plans and their parts without a user filter", async () => {
    const plan = await applied({ days: [{ date: TODAY, title: "Secret" }] });
    const [monday] = await rows();
    await deleteTodo(db, pim, monday!.id, NOW);
    for (const table of [plans, planTasks, planDays, planSkips]) {
      expect(await scoped(db, pim.id, (tx) => tx.select().from(table), NOW)).not.toEqual([]);
      expect(await scoped(db, mew.id, (tx) => tx.select().from(table), NOW)).toEqual([]);
    }
    const stolen = await scoped(
      db,
      mew.id,
      (tx) => tx.update(plans).set({ title: "x" }).where(eq(plans.id, plan.id)).returning(),
      NOW,
    );
    expect(stolen).toEqual([]);
  });
});

describe("queries", () => {
  it("lists any number of plans with the same number of queries", async () => {
    const listing = () =>
      countQueries((counted) => listPlans(counted, pim, { status: "active" }, NOW));
    await applied();
    const one = await listing();
    await applied();
    await applied();
    expect(one).toBeGreaterThan(1);
    expect(await listing()).toBe(one);
  });
});
