import { describe, expect, it } from "vitest";

import { carryOverUpdates, type CarryTodo } from "./todo-carry-over";

const todo = (overrides: Partial<CarryTodo> & { id: string }): CarryTodo => ({
  date: "2026-12-17",
  doneAt: null,
  carriedDays: 0,
  ...overrides,
});

describe("carryOverUpdates", () => {
  it("moves two unfinished to-dos from 3 days ago to today and keeps their order", () => {
    const updates = carryOverUpdates([todo({ id: "a" }), todo({ id: "b" })], "2026-12-20");
    expect(updates).toEqual([
      { id: "a", date: "2026-12-20", carriedDays: 3 },
      { id: "b", date: "2026-12-20", carriedDays: 3 },
    ]);
  });

  it("leaves ticked, today's and future to-dos alone", () => {
    const updates = carryOverUpdates(
      [
        todo({ id: "done", doneAt: new Date("2026-12-18T10:00:00Z") }),
        todo({ id: "today", date: "2026-12-20" }),
        todo({ id: "later", date: "2026-12-25" }),
      ],
      "2026-12-20",
    );
    expect(updates).toEqual([]);
  });

  it("counts from the first planned day when it moves a second time", () => {
    const [update] = carryOverUpdates(
      [todo({ id: "a", date: "2026-12-19", carriedDays: 2 })],
      "2026-12-20",
    );
    expect(update?.carriedDays).toBe(3);
  });

  it("gives nothing to do the second time Today opens on the same day", () => {
    const first = carryOverUpdates([todo({ id: "a" })], "2026-12-20");
    const moved = first.map((u) => todo({ id: u.id, date: u.date, carriedDays: u.carriedDays }));
    expect(carryOverUpdates(moved, "2026-12-20")).toEqual([]);
  });
});
