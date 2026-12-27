import { describe, expect, it } from "vitest";

import { pollDraftError, pollOptionsError } from "./poll";
import type { EventTime } from "./recurrence";

const NOW = new Date("2027-03-01T10:00:00Z");
const TODAY = "2027-03-01";
const day = (startDate: string, endDate = startDate): EventTime => ({
  allDay: true,
  startDate,
  endDate,
});
const timed = (from: string, to: string): EventTime => ({
  allDay: false,
  startsAt: new Date(from),
  endsAt: new Date(to),
  tz: "Asia/Bangkok",
});
const check = (...options: EventTime[]) => pollOptionsError(options, NOW, TODAY);

describe("pollOptionsError", () => {
  it("accepts today, a running time and dates that only overlap", () => {
    expect(check(day(TODAY), day("2027-02-28", TODAY))).toBeNull();
    expect(check(timed("2027-03-01T09:00:00Z", "2027-03-01T11:00:00Z"))).toBeNull();
    expect(check(day("2027-03-05", "2027-03-07"), day("2027-03-06"))).toBeNull();
  });

  it("refuses a date that is over", () => {
    expect(check(day("2027-02-28"))).toBe("pollPast");
    expect(check(timed("2027-03-01T08:00:00Z", "2027-03-01T10:00:00Z"))).toBe("pollPast");
  });

  it("refuses an end before its start", () => {
    expect(check(timed("2027-03-05T12:00:00Z", "2027-03-05T11:00:00Z"))).toBe("endBeforeStart");
    expect(check(day("2027-03-07", "2027-03-05"))).toBe("endBeforeStart");
  });

  it("refuses the same date twice", () => {
    expect(check(day("2027-03-05"), day("2027-03-05"))).toBe("pollDuplicate");
    const evening = timed("2027-03-05T12:00:00Z", "2027-03-05T14:00:00Z");
    expect(check(evening, { ...evening })).toBe("pollDuplicate");
  });
});

describe("pollDraftError", () => {
  const add = (draft: EventTime, ...taken: EventTime[]) => pollDraftError(draft, taken, NOW, TODAY);

  it("does not blame the new date for one on the list that has run out", () => {
    expect(add(day("2027-03-06"), day("2027-02-20"))).toBeNull();
  });

  it("refuses a new date that is over, backwards or already there", () => {
    expect(add(day("2027-02-20"))).toBe("pollPast");
    expect(add(day("2027-03-07", "2027-03-05"))).toBe("endBeforeStart");
    expect(add(day("2027-03-06"), day("2027-03-06"))).toBe("pollDuplicate");
  });
});
