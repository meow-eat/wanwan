import { describe, expect, it } from "vitest";

import {
  instantAt,
  plainDateIn,
  startOfDayIn,
  wallClockStamp,
  zonedParts,
  zoneOffsetMs,
} from "./zoned-time";

const HOUR = 3_600_000;

describe("plainDateIn", () => {
  it("gives the day in the zone, not in UTC", () => {
    const instant = new Date("2026-12-21T16:30:00Z");
    expect(plainDateIn(instant, "Europe/London")).toBe("2026-12-21");
    expect(plainDateIn(instant, "Asia/Bangkok")).toBe("2026-12-21");
    expect(plainDateIn(new Date("2026-12-21T18:00:00Z"), "Asia/Bangkok")).toBe("2026-12-22");
  });
  it("reads midnight as hour 0, not 24", () => {
    expect(zonedParts(new Date("2026-12-21T17:00:00Z"), "Asia/Bangkok").hour).toBe(0);
  });
});

describe("zoneOffsetMs", () => {
  it("changes with daylight saving", () => {
    expect(zoneOffsetMs(new Date("2027-03-27T12:00:00Z"), "Europe/London")).toBe(0);
    expect(zoneOffsetMs(new Date("2027-03-29T12:00:00Z"), "Europe/London")).toBe(HOUR);
    expect(zoneOffsetMs(new Date("2027-03-29T12:00:00Z"), "Asia/Bangkok")).toBe(7 * HOUR);
  });
});

describe("startOfDayIn", () => {
  it("is 17:00 UTC the day before in Bangkok", () => {
    expect(startOfDayIn("2026-12-21", "Asia/Bangkok").toISOString()).toBe(
      "2026-12-20T17:00:00.000Z",
    );
  });
  it("is right on the day the clocks go forward", () => {
    expect(startOfDayIn("2027-03-28", "Europe/London").toISOString()).toBe(
      "2027-03-28T00:00:00.000Z",
    );
    expect(startOfDayIn("2027-03-29", "Europe/London").toISOString()).toBe(
      "2027-03-28T23:00:00.000Z",
    );
  });
});

describe("wallClockStamp", () => {
  it("writes the local time the way DTSTART does", () => {
    expect(wallClockStamp(new Date("2026-12-21T16:30:00Z"), "Asia/Bangkok")).toBe(
      "20261221T233000",
    );
  });
});

describe("instantAt", () => {
  it("turns a wall-clock time into the instant it happens", () => {
    expect(instantAt("2026-12-19", "19:00", "Asia/Bangkok").toISOString()).toBe(
      "2026-12-19T12:00:00.000Z",
    );
  });

  it("follows daylight saving on each side of the change", () => {
    expect(instantAt("2027-03-27", "19:00", "Europe/London").toISOString()).toBe(
      "2027-03-27T19:00:00.000Z",
    );
    expect(instantAt("2027-03-29", "19:00", "Europe/London").toISOString()).toBe(
      "2027-03-29T18:00:00.000Z",
    );
  });

  it("moves a time that does not exist to the hour after", () => {
    expect(instantAt("2027-03-28", "01:30", "Europe/London").toISOString()).toBe(
      "2027-03-28T01:30:00.000Z",
    );
  });

  it("does the same west of UTC, where the clock jumps from 02:00 to 03:00", () => {
    // 02:30 on 14 Mar 2027 does not exist in New York; the hour after is 03:30 EDT, which is 07:30 UTC.
    expect(instantAt("2027-03-14", "02:30", "America/New_York").toISOString()).toBe(
      "2027-03-14T07:30:00.000Z",
    );
    expect(instantAt("2027-03-14", "01:30", "America/New_York").toISOString()).toBe(
      "2027-03-14T06:30:00.000Z",
    );
    expect(instantAt("2027-03-14", "03:30", "America/New_York").toISOString()).toBe(
      "2027-03-14T07:30:00.000Z",
    );
  });

  it("takes the first of the two times when the clock goes back", () => {
    // 01:30 on 7 Nov 2027 happens twice in New York; the first is still EDT (05:30 UTC).
    expect(instantAt("2027-11-07", "01:30", "America/New_York").toISOString()).toBe(
      "2027-11-07T05:30:00.000Z",
    );
  });
});
