import { describe, expect, it } from "vitest";

import { endsBeforeStart, toEventTime, toEventTimeFields } from "./event-time";

const bangkok = "Asia/Bangkok";

describe("toEventTime", () => {
  it("is all-day when there are no clock times", () => {
    expect(
      toEventTime({
        startDate: "2026-12-19",
        endDate: "2026-12-19",
        startTime: null,
        endTime: null,
        tz: bangkok,
      }),
    ).toEqual({ allDay: true, startDate: "2026-12-19", endDate: "2026-12-19" });
  });

  it("reads the clock in the event's zone, and a multi-day event keeps both dates", () => {
    const time = toEventTime({
      startDate: "2026-12-19",
      endDate: "2026-12-20",
      startTime: "19:00",
      endTime: "01:30",
      tz: bangkok,
    });
    expect(time).toEqual({
      allDay: false,
      startsAt: new Date("2026-12-19T12:00:00Z"),
      endsAt: new Date("2026-12-19T18:30:00Z"),
      tz: bangkok,
    });
  });
});

describe("endsBeforeStart", () => {
  it("compares dates for an all-day event and instants for a timed one", () => {
    expect(endsBeforeStart({ allDay: true, startDate: "2026-12-20", endDate: "2026-12-19" })).toBe(
      true,
    );
    expect(endsBeforeStart({ allDay: true, startDate: "2026-12-19", endDate: "2026-12-19" })).toBe(
      false,
    );
    const timed = (start: string, end: string) =>
      endsBeforeStart({
        allDay: false,
        startsAt: new Date(start),
        endsAt: new Date(end),
        tz: bangkok,
      });
    expect(timed("2026-12-19T12:00:00Z", "2026-12-19T11:59:00Z")).toBe(true);
    expect(timed("2026-12-19T12:00:00Z", "2026-12-19T12:00:00Z")).toBe(false);
  });
});

describe("toEventTimeFields", () => {
  it("gives back what toEventTime was given", () => {
    const fields = {
      startDate: "2026-12-19",
      endDate: "2026-12-20",
      startTime: "19:00",
      endTime: "01:30",
    };
    expect(toEventTimeFields(toEventTime({ ...fields, tz: bangkok }))).toEqual(fields);
  });

  it("has no clock times for an all-day event", () => {
    expect(
      toEventTimeFields({ allDay: true, startDate: "2026-12-19", endDate: "2026-12-21" }),
    ).toEqual({
      startDate: "2026-12-19",
      endDate: "2026-12-21",
      startTime: null,
      endTime: null,
    });
  });
});
