import { describe, expect, it } from "vitest";

import { dayGrid } from "./day-grid";

const ZONE = "Asia/Bangkok";
const DAY = "2026-12-16";
/** Times are written as Bangkok wall clock. */
const at = (time: string, date = DAY) => new Date(`${date}T${time}:00+07:00`);
const event = (from: string, to: string) => ({ startsAt: at(from), endsAt: at(to) });
const layout = (events: { startsAt: Date; endsAt: Date }[]) => dayGrid(events, DAY, ZONE);

describe("the hours of the grid", () => {
  it("is 09 to 21 for an empty day", () => {
    expect(layout([])).toMatchObject({ fromHour: 9, toHour: 21, blocks: [] });
  });

  it("grows to fit early and late events", () => {
    const grid = layout([event("06:30", "07:00"), event("22:00", "23:30")]);
    expect(grid).toMatchObject({ fromHour: 6, toHour: 24 });
  });

  it("cuts an event that runs past midnight to the day shown", () => {
    const overnight = { startsAt: at("22:00", "2026-12-15"), endsAt: at("02:00") };
    expect(layout([overnight]).blocks[0]).toMatchObject({ start: 0, end: 120 });
  });
});

describe("events that overlap", () => {
  it("stand side by side, and only with those they touch", () => {
    const { blocks } = layout([
      event("10:00", "12:00"),
      event("11:00", "13:00"),
      event("12:00", "14:00"),
      event("18:00", "19:00"),
    ]);
    expect(blocks.map(({ column, columns }) => [column, columns])).toEqual([
      [0, 2],
      [1, 2],
      [0, 2],
      [0, 1],
    ]);
  });

  it("counts an event with no length as taking room", () => {
    const { blocks } = layout([event("10:00", "10:00"), event("10:15", "11:00")]);
    expect(blocks.map((b) => b.columns)).toEqual([2, 2]);
  });
});
