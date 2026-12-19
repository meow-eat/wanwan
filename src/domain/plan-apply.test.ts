import { describe, expect, it } from "vitest";

import { config } from "../config";
import {
  planChanges,
  type PlanTask,
  type PlanTodo,
  summarizePlanChanges,
  taskDates,
} from "./plan-apply";

/** Mon 21 Dec 2026 to Sun 17 Jan 2027: four whole weeks. */
const range = { startDate: "2026-12-21", endDate: "2027-01-17" };

const read: PlanTask = {
  id: "read",
  title: "Read",
  mode: "weekdays",
  weekdays: [1, 3, 5],
  dates: null,
};

const todo = (overrides: Partial<PlanTodo> & { id: string }): PlanTodo => ({
  planTaskId: "read",
  date: "2026-12-28",
  title: "Read",
  done: false,
  detached: false,
  ...overrides,
});

describe("taskDates", () => {
  it("every day fills the whole range", () => {
    expect(taskDates({ ...read, mode: "daily" }, range)).toHaveLength(28);
  });

  it("Mon, Wed and Fri for 4 weeks is 12 days", () => {
    const days = taskDates(read, range);
    expect(days).toHaveLength(12);
    expect(days.slice(0, 4)).toEqual(["2026-12-21", "2026-12-23", "2026-12-25", "2026-12-28"]);
  });

  it("lists only chosen days that fall inside the range", () => {
    const task: PlanTask = {
      ...read,
      mode: "dates",
      weekdays: null,
      dates: ["2026-12-20", "2026-12-24", "2027-01-17", "2027-01-18"],
    };
    expect(taskDates(task, range)).toEqual(["2026-12-24", "2027-01-17"]);
  });

  it("stops at the plan limit even if the end date is far away", () => {
    const days = taskDates(
      { ...read, mode: "daily" },
      { startDate: "2026-12-21", endDate: "9999-12-31" },
    );
    expect(days).toHaveLength(config.plan.maxDays);
  });

  it("is empty when a task has no weekdays or dates", () => {
    expect(taskDates({ ...read, weekdays: null }, range)).toEqual([]);
    expect(taskDates({ ...read, mode: "dates", dates: null }, range)).toEqual([]);
  });
});

describe("planChanges: first apply", () => {
  it("creates 12 to-dos, one per due day, and nothing else", () => {
    const changes = planChanges({ range, tasks: [read], existing: [], today: "2026-12-20" });
    expect(summarizePlanChanges(changes)).toEqual({ create: 12, change: 0, remove: 0 });
    expect(changes.create[0]).toEqual({ planTaskId: "read", date: "2026-12-21", title: "Read" });
  });

  it("creates today's own slot, and nothing for earlier days", () => {
    const changes = planChanges({ range, tasks: [read], existing: [], today: "2026-12-23" });
    expect(changes.create.map((c) => c.date)[0]).toBe("2026-12-23");
  });

  it("puts the first day on Today when the plan starts today", () => {
    const changes = planChanges({ range, tasks: [read], existing: [], today: "2026-12-21" });
    expect(changes.create[0]?.date).toBe("2026-12-21");
  });

  it("is a plain no-op when applied again", () => {
    const first = planChanges({ range, tasks: [read], existing: [], today: "2026-12-20" });
    const existing = first.create.map((c, i) => todo({ id: `t${i}`, date: c.date }));
    const again = planChanges({ range, tasks: [read], existing, today: "2026-12-20" });
    expect(summarizePlanChanges(again)).toEqual({ create: 0, change: 0, remove: 0 });
  });
});

describe("planChanges: editing a plan", () => {
  const today = "2026-12-30";
  const base = { range, today };

  it("removes unticked to-dos on days the task no longer covers", () => {
    const existing = [
      todo({ id: "keep", date: "2027-01-01" }),
      todo({ id: "gone", date: "2027-01-02" }),
    ];
    const tasks = [{ ...read, weekdays: [5] }];
    const changes = planChanges({ ...base, tasks, existing });
    expect(changes.remove).toEqual(["gone"]);
  });

  it("renames future unticked to-dos when the task is renamed", () => {
    const existing = [todo({ id: "a", date: "2027-01-01" })];
    const changes = planChanges({ ...base, tasks: [{ ...read, title: "Read ch. 3" }], existing });
    expect(changes.rename).toEqual([{ id: "a", title: "Read ch. 3" }]);
  });

  it("rewrites today's unticked to-do like any later day", () => {
    const existing = [todo({ id: "today", date: "2026-12-30" })];
    const renamed = planChanges({ ...base, tasks: [{ ...read, title: "New" }], existing });
    expect(renamed.rename).toEqual([{ id: "today", title: "New" }]);
    expect(planChanges({ ...base, tasks: [], existing }).remove).toEqual(["today"]);
  });

  it("never touches ticked, earlier or hand-edited to-dos", () => {
    const untouched = [
      todo({ id: "ticked", date: "2027-01-01", done: true }),
      todo({ id: "tickedToday", date: "2026-12-30", done: true }),
      todo({ id: "past", date: "2026-12-28" }),
      todo({ id: "edited", date: "2027-01-04", detached: true, title: "My own words" }),
    ];
    const changes = planChanges({ ...base, tasks: [], existing: untouched });
    expect(changes).toEqual({ create: [], rename: [], remove: [] });
  });

  it("does not fill a slot that already holds a ticked or hand-edited to-do", () => {
    const existing = [
      todo({ id: "ticked", date: "2027-01-01", done: true }),
      todo({ id: "edited", date: "2027-01-04", detached: true }),
    ];
    const changes = planChanges({ ...base, tasks: [read], existing });
    expect(changes.create.map((c) => c.date)).not.toContain("2027-01-01");
    expect(changes.create.map((c) => c.date)).not.toContain("2027-01-04");
  });

  it("removes a future to-do whose task was deleted from the plan", () => {
    const orphan = todo({ id: "orphan", planTaskId: null, date: "2027-01-06" });
    expect(planChanges({ ...base, tasks: [read], existing: [orphan] }).remove).toEqual(["orphan"]);
  });

  it("removes future to-dos after the plan's end date is moved earlier", () => {
    const existing = [todo({ id: "late", date: "2027-01-15" })];
    const shorter = { ...base, range: { ...range, endDate: "2027-01-08" } };
    expect(planChanges({ ...shorter, tasks: [read], existing }).remove).toEqual(["late"]);
  });
});
