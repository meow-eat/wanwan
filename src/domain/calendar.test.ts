import { describe, expect, it } from "vitest";

import { dayDots, isBar, layoutBars, shiftView, viewRange } from "./calendar";

const ZONE = "Asia/Bangkok";
const timed = (from: string, to: string) =>
  ({ allDay: false, startsAt: new Date(from), endsAt: new Date(to) }) as const;

describe("the days a view shows", () => {
  it("is one day, a Monday week, or whole weeks around a month", () => {
    expect(viewRange("day", "2026-12-16")).toEqual({ from: "2026-12-16", to: "2026-12-16" });
    expect(viewRange("week", "2026-12-20")).toEqual({ from: "2026-12-14", to: "2026-12-20" });
    expect(viewRange("month", "2026-12-16")).toEqual({ from: "2026-11-30", to: "2027-01-03" });
  });

  it("steps by a day, a week or a month, keeping to days that exist", () => {
    expect(shiftView("day", "2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftView("week", "2027-01-01", -1)).toBe("2026-12-25");
    expect(shiftView("month", "2027-01-31", 1)).toBe("2027-02-28");
    expect(shiftView("month", "2027-01-15", -1)).toBe("2026-12-15");
  });
});

describe("what is drawn as a bar", () => {
  it("is an all-day event of two days or more", () => {
    const days = { allDay: true, startDate: "2026-12-21", endDate: "2026-12-23" } as const;
    expect(isBar(days, ZONE)).toBe(true);
    expect(isBar({ ...days, endDate: "2026-12-21" }, ZONE)).toBe(false);
  });

  it("is a timed event only when it lasts a day", () => {
    expect(isBar(timed("2026-12-21T15:00:00Z", "2026-12-21T19:00:00Z"), ZONE)).toBe(false);
    expect(isBar(timed("2026-12-21T02:00:00Z", "2026-12-23T02:00:00Z"), ZONE)).toBe(true);
  });
});

describe("bars in a week", () => {
  const week = { from: "2026-12-21", to: "2026-12-27" };

  it("is cut to the week and marked when it goes on", () => {
    const [bar] = layoutBars([{ first: "2026-12-19", last: "2026-12-29" }], week);
    expect(bar).toMatchObject({ start: 0, end: 6, continuesBefore: true, continuesAfter: true });
  });

  it("stacks bars that share a day and reuses a lane that is free", () => {
    const bars = layoutBars(
      [
        { first: "2026-12-21", last: "2026-12-23" },
        { first: "2026-12-23", last: "2026-12-24" },
        { first: "2026-12-25", last: "2026-12-26" },
        { first: "2027-01-05", last: "2027-01-06" },
      ],
      week,
    );
    expect(bars.map(({ start, end, lane }) => [start, end, lane])).toEqual([
      [0, 2, 0],
      [2, 3, 1],
      [4, 5, 0],
    ]);
  });
});

describe("the dots of a day", () => {
  it("shows 3 colours for 5 events in 4 groups, own and duo first", () => {
    const events = [
      { color: "purple", kind: "friends" },
      { color: "green", kind: "friends" },
      { color: "duo", kind: "duo" },
      { color: "yellow", kind: "friends" },
      { color: "mine", kind: "mine" },
    ] as const;
    expect(dayDots(events, 3)).toEqual(["mine", "duo", "purple"]);
  });

  it("shows a shared colour once", () => {
    const events = [
      { color: "purple", kind: "friends" },
      { color: "purple", kind: "friends" },
    ] as const;
    expect(dayDots(events, 3)).toEqual(["purple"]);
  });
});
