import { describe, expect, it } from "vitest";

import {
  buildRrule,
  type EventTime,
  occurrencesInWindow,
  parseRrule,
  type Repeat,
} from "./recurrence";

const weekly = (end: Repeat["end"]): Repeat => ({ frequency: "weekly", interval: 1, end });
const window = (from: string, to: string, timeZone = "Asia/Bangkok") => ({ from, to, timeZone });

/** 19:00–21:30 in Bangkok on Monday 21 Dec 2026. */
const dinner: EventTime = {
  allDay: false,
  startsAt: new Date("2026-12-21T12:00:00Z"),
  endsAt: new Date("2026-12-21T14:30:00Z"),
  tz: "Asia/Bangkok",
};

const day = (startDate: string, endDate = startDate): EventTime => ({
  allDay: true,
  startDate,
  endDate,
});

function starts(hits: ReturnType<typeof occurrencesInWindow>): string[] {
  return hits.map((hit) => (hit.allDay ? hit.startDate : hit.startsAt.toISOString()));
}

describe("buildRrule and parseRrule", () => {
  it("writes frequency and count but not an end date", () => {
    expect(buildRrule(weekly({ kind: "never" }))).toBe("FREQ=WEEKLY");
    expect(buildRrule(weekly({ kind: "count", count: 3 }))).toBe("FREQ=WEEKLY;COUNT=3");
    expect(buildRrule(weekly({ kind: "until", date: "2027-01-31" }))).toBe("FREQ=WEEKLY");
  });
  it("writes and reads an interval of 2 (every other week)", () => {
    const everyOther: Repeat = {
      frequency: "weekly",
      interval: 2,
      end: { kind: "count", count: 3 },
    };
    expect(buildRrule(everyOther)).toBe("FREQ=WEEKLY;INTERVAL=2;COUNT=3");
    expect(parseRrule("FREQ=WEEKLY;INTERVAL=2;COUNT=3")).toEqual({
      frequency: "weekly",
      interval: 2,
      count: 3,
    });
  });
  it("reads back what it wrote and nothing else", () => {
    expect(parseRrule("FREQ=MONTHLY;COUNT=12")).toEqual({
      frequency: "monthly",
      interval: 1,
      count: 12,
    });
    expect(parseRrule("FREQ=DAILY")).toEqual({ frequency: "daily", interval: 1, count: null });
    expect(parseRrule("FREQ=WEEKLY;BYDAY=MO")).toBeNull();
  });
});

describe("a timed event", () => {
  it("is one occurrence when it does not repeat, and none outside the window", () => {
    expect(occurrencesInWindow(dinner, null, window("2026-12-21", "2026-12-21"))).toHaveLength(1);
    expect(occurrencesInWindow(dinner, null, window("2026-12-22", "2026-12-31"))).toHaveLength(0);
  });

  it("repeating weekly 3 times gives 21 Dec, 28 Dec and 4 Jan only", () => {
    const hits = occurrencesInWindow(
      dinner,
      weekly({ kind: "count", count: 3 }),
      window("2026-12-01", "2027-02-28"),
    );
    expect(starts(hits)).toEqual([
      "2026-12-21T12:00:00.000Z",
      "2026-12-28T12:00:00.000Z",
      "2027-01-04T12:00:00.000Z",
    ]);
  });

  it("keeps each occurrence as long as the first", () => {
    const [hit] = occurrencesInWindow(
      dinner,
      weekly({ kind: "never" }),
      window("2026-12-28", "2026-12-28"),
    );
    expect(hit && !hit.allDay && hit.endsAt.toISOString()).toBe("2026-12-28T14:30:00.000Z");
  });

  it("stops after the end date, counted in the event's own zone", () => {
    const hits = occurrencesInWindow(
      dinner,
      weekly({ kind: "until", date: "2027-01-03" }),
      window("2026-12-01", "2027-02-28"),
    );
    expect(hits).toHaveLength(2);
  });

  it("keeps the local time across the day the clocks change", () => {
    const london: EventTime = {
      allDay: false,
      startsAt: new Date("2027-03-14T19:00:00Z"),
      endsAt: new Date("2027-03-14T20:00:00Z"),
      tz: "Europe/London",
    };
    const hits = occurrencesInWindow(
      london,
      weekly({ kind: "count", count: 4 }),
      window("2027-03-01", "2027-04-30", "Europe/London"),
    );
    expect(starts(hits)).toEqual([
      "2027-03-14T19:00:00.000Z",
      "2027-03-21T19:00:00.000Z",
      "2027-03-28T18:00:00.000Z",
      "2027-04-04T18:00:00.000Z",
    ]);
  });

  it("includes an occurrence that began before the window but is still running", () => {
    const overnight: EventTime = {
      allDay: false,
      startsAt: new Date("2026-12-21T15:00:00Z"),
      endsAt: new Date("2026-12-22T03:00:00Z"),
      tz: "Asia/Bangkok",
    };
    const hits = occurrencesInWindow(
      overnight,
      weekly({ kind: "never" }),
      window("2026-12-29", "2026-12-29"),
    );
    expect(starts(hits)).toEqual(["2026-12-28T15:00:00.000Z"]);
  });

  it("follows the window's zone for which days count: 19:00 in Bangkok is already 22 Dec in Auckland", () => {
    expect(
      occurrencesInWindow(dinner, null, window("2026-12-21", "2026-12-21", "Pacific/Auckland")),
    ).toHaveLength(0);
    expect(
      occurrencesInWindow(dinner, null, window("2026-12-22", "2026-12-22", "Pacific/Auckland")),
    ).toHaveLength(1);
  });
});

describe("an all-day event", () => {
  it("stays on its own date whatever the viewer's zone", () => {
    const christmas = day("2026-12-25");
    for (const zone of ["Asia/Bangkok", "Pacific/Auckland", "America/Los_Angeles"]) {
      expect(
        starts(occurrencesInWindow(christmas, null, window("2026-12-25", "2026-12-25", zone))),
      ).toEqual(["2026-12-25"]);
    }
  });

  it("repeats yearly", () => {
    const hits = occurrencesInWindow(
      day("2026-12-25"),
      { frequency: "yearly", interval: 1, end: { kind: "never" } },
      window("2027-12-01", "2028-12-31"),
    );
    expect(starts(hits)).toEqual(["2027-12-25", "2028-12-25"]);
  });

  it("keeps the length of a multi-day event and finds one that started earlier", () => {
    const trip = day("2026-12-21", "2026-12-23");
    const hits = occurrencesInWindow(
      trip,
      weekly({ kind: "never" }),
      window("2026-12-29", "2026-12-29"),
    );
    expect(hits).toEqual([{ allDay: true, startDate: "2026-12-28", endDate: "2026-12-30" }]);
  });

  it("repeating monthly on the 31st skips the months that have no 31st", () => {
    const hits = occurrencesInWindow(
      day("2027-01-31"),
      { frequency: "monthly", interval: 1, end: { kind: "count", count: 4 } },
      window("2027-01-01", "2027-12-31"),
    );
    expect(starts(hits)).toEqual(["2027-01-31", "2027-03-31", "2027-05-31", "2027-07-31"]);
  });

  it("stops at the end date, which is included", () => {
    const hits = occurrencesInWindow(
      day("2026-12-21"),
      { frequency: "daily", interval: 1, end: { kind: "until", date: "2026-12-23" } },
      window("2026-12-01", "2026-12-31"),
    );
    expect(starts(hits)).toEqual(["2026-12-21", "2026-12-22", "2026-12-23"]);
  });
});

describe("the limits", () => {
  const daily: Repeat = { frequency: "daily", interval: 1, end: { kind: "never" } };

  it("cuts a window of years short instead of expanding all of it", () => {
    const hits = occurrencesInWindow(day("2026-01-01"), daily, window("2026-01-01", "2030-12-31"));
    expect(hits).toHaveLength(400);
    expect(starts(hits).at(-1)).toBe("2027-02-04");
  });

  it("still answers a window decades after a daily event started", () => {
    const hits = occurrencesInWindow(day("2026-01-01"), daily, window("2060-02-01", "2060-02-03"));
    expect(starts(hits)).toEqual(["2060-02-01", "2060-02-02", "2060-02-03"]);
  });

  it("answers the same for a timed daily rule decades ahead", () => {
    expect(occurrencesInWindow(dinner, daily, window("2060-02-01", "2060-02-01"))).toHaveLength(1);
  });
});

describe("an event with no length", () => {
  it("is found on the first instant of the window, and not on the instant the window ends", () => {
    const atMidnight: EventTime = {
      allDay: false,
      startsAt: new Date("2026-12-20T17:00:00Z"),
      endsAt: new Date("2026-12-20T17:00:00Z"),
      tz: "Asia/Bangkok",
    };
    expect(
      starts(occurrencesInWindow(atMidnight, null, window("2026-12-21", "2026-12-21"))),
    ).toEqual(["2026-12-20T17:00:00.000Z"]);
    expect(
      starts(occurrencesInWindow(atMidnight, null, window("2026-12-20", "2026-12-20"))),
    ).toEqual([]);
  });
});
