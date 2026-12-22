import { describe, expect, it } from "vitest";

import { config } from "../config";
import {
  overfullDay,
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
  detail: null,
  weekdays: [1, 3, 5],
  dates: null,
};

/** A to-do made by the task `read`, still in the slot it was made for. */
const todo = (overrides: Partial<PlanTodo> & { id: string }): PlanTodo => {
  const date = overrides.date ?? "2026-12-28";
  return {
    source: "task",
    planTaskId: "read",
    planDate: date,
    title: "Read",
    detail: null,
    done: false,
    detached: false,
    carried: false,
    ...overrides,
    date,
  };
};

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
    expect(changes.create[0]).toEqual({
      source: "task",
      planTaskId: "read",
      date: "2026-12-21",
      title: "Read",
      detail: null,
    });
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
    expect(changes.update).toEqual([{ id: "a", title: "Read ch. 3", detail: null }]);
  });

  it("rewrites today's unticked to-do like any later day", () => {
    const existing = [todo({ id: "today", date: "2026-12-30" })];
    const renamed = planChanges({ ...base, tasks: [{ ...read, title: "New" }], existing });
    expect(renamed.update).toEqual([{ id: "today", title: "New", detail: null }]);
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
    expect(changes).toEqual({ create: [], update: [], remove: [] });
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

describe("planChanges: to-dos the person dealt with", () => {
  const base = { range, today: "2026-12-30", tasks: [read] };
  const dates = (changes: ReturnType<typeof planChanges>) => changes.create.map((c) => c.date);

  it("does not make a deleted to-do again", () => {
    const skips = [{ source: "task" as const, planTaskId: "read", date: "2027-01-01" }];
    const changes = planChanges({ ...base, existing: [], skips });
    expect(dates(changes)).not.toContain("2027-01-01");
    expect(dates(changes)).toContain("2027-01-04");
  });

  it("does not fill the day a to-do was moved away from", () => {
    const moved = todo({ id: "m", planDate: "2027-01-01", date: "2027-01-02", detached: true });
    expect(dates(planChanges({ ...base, existing: [moved] }))).not.toContain("2027-01-01");
  });

  it("leaves a carried-over to-do alone and still wants the day's own", () => {
    const late = todo({ id: "late", planDate: "2026-12-28", date: "2026-12-30", carried: true });
    const changes = planChanges({ ...base, tasks: [{ ...read, title: "New" }], existing: [late] });
    expect(changes.update).toEqual([]);
    expect(changes.remove).toEqual([]);
    expect(dates(changes)).toContain("2026-12-30");
  });

  it("updates a to-do when only the task's detail changed", () => {
    const existing = [todo({ id: "a", date: "2027-01-01" })];
    const changes = planChanges({ ...base, tasks: [{ ...read, detail: "3 lines" }], existing });
    expect(changes.update).toEqual([{ id: "a", title: "Read", detail: "3 lines" }]);
  });
});

describe("planChanges: day by day", () => {
  const base = { range, today: "2026-12-21", tasks: [] };
  const weekdaysOnly = [1, 2, 3, 4, 5];
  const days = [
    { date: "2026-12-23", title: "Read ch. 3" },
    { date: "2026-12-26", title: "On a Saturday" },
    { date: "2027-02-01", title: "After the end" },
  ];
  const written = todo({
    id: "d",
    source: "day",
    planTaskId: null,
    date: "2026-12-23",
    title: "Read ch. 3",
  });

  it("makes a to-do named after each written day that is picked and in range", () => {
    const changes = planChanges({ ...base, days, dayWeekdays: weekdaysOnly, existing: [] });
    expect(changes.create).toEqual([
      { source: "day", planTaskId: null, date: "2026-12-23", title: "Read ch. 3", detail: null },
    ]);
  });

  it("renames the to-do when the day's text changes", () => {
    const changed = [{ date: "2026-12-23", title: "Mock test" }];
    const changes = planChanges({
      ...base,
      days: changed,
      dayWeekdays: weekdaysOnly,
      existing: [written],
    });
    expect(changes.update).toEqual([{ id: "d", title: "Mock test", detail: null }]);
  });

  it("removes the to-do when the text is cleared", () => {
    const changes = planChanges({
      ...base,
      days: [],
      dayWeekdays: weekdaysOnly,
      existing: [written],
    });
    expect(changes.remove).toEqual(["d"]);
  });

  it("does not take the to-do of a deleted task for a day's to-do", () => {
    const orphan = todo({ id: "o", planTaskId: null, date: "2026-12-23", title: "Read ch. 3" });
    const changes = planChanges({
      ...base,
      days,
      dayWeekdays: weekdaysOnly,
      existing: [orphan],
    });
    expect(changes.remove).toEqual(["o"]);
    expect(changes.create).toHaveLength(1);
  });
});

describe("overfullDay", () => {
  const slot = (date: string) => ({
    source: "task" as const,
    planTaskId: "read",
    date,
    title: "Read",
    detail: null,
  });
  const changes = { create: [slot("2027-01-04"), slot("2027-01-01")], update: [], remove: ["x"] };
  const full = new Map([
    ["2027-01-01", 2],
    ["2027-01-04", 2],
  ]);

  it("names the earliest day that would pass the limit", () => {
    expect(overfullDay(changes, [], full, 2)).toBe("2027-01-01");
  });

  it("counts the to-dos being removed as free places", () => {
    const existing = [todo({ id: "x", date: "2027-01-01" })];
    expect(overfullDay(changes, existing, full, 2)).toBe("2027-01-04");
  });

  it("is null when every day has room", () => {
    expect(overfullDay(changes, [], full, 3)).toBeNull();
  });
});
