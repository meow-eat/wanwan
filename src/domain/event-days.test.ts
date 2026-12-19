import { describe, expect, it } from "vitest";

import { occurrenceDays, occurrenceSpan } from "./event-days";
import type { Occurrence } from "./recurrence";

const timed = (startsAt: string, endsAt: string): Occurrence => ({
  allDay: false,
  startsAt: new Date(startsAt),
  endsAt: new Date(endsAt),
});

describe("occurrenceSpan", () => {
  const lateNight = timed("2026-12-21T16:30:00Z", "2026-12-21T17:30:00Z");

  it("moves a timed event with the viewer's zone: 23:30 in Bangkok is 16:30 in London", () => {
    expect(occurrenceSpan(lateNight, "Europe/London").first).toBe("2026-12-21");
    expect(occurrenceSpan(lateNight, "Asia/Bangkok")).toEqual({
      first: "2026-12-21",
      last: "2026-12-22",
    });
  });

  it("keeps an all-day event on its date in every zone", () => {
    const allDay: Occurrence = { allDay: true, startDate: "2026-12-21", endDate: "2026-12-21" };
    expect(occurrenceSpan(allDay, "Pacific/Auckland")).toEqual({
      first: "2026-12-21",
      last: "2026-12-21",
    });
  });

  it("does not spill into the next day when it ends exactly at midnight", () => {
    const span = occurrenceSpan(
      timed("2026-12-21T12:00:00Z", "2026-12-21T17:00:00Z"),
      "Asia/Bangkok",
    );
    expect(span).toEqual({ first: "2026-12-21", last: "2026-12-21" });
  });

  it("stays on the start day when it has no length", () => {
    expect(
      occurrenceSpan(timed("2026-12-21T12:00:00Z", "2026-12-21T12:00:00Z"), "Asia/Bangkok").last,
    ).toBe("2026-12-21");
  });
});

describe("occurrenceDays", () => {
  it("lists every day of a multi-day event", () => {
    const trip: Occurrence = { allDay: true, startDate: "2026-12-21", endDate: "2026-12-23" };
    expect(occurrenceDays(trip, "Asia/Bangkok")).toEqual([
      "2026-12-21",
      "2026-12-22",
      "2026-12-23",
    ]);
  });
});
