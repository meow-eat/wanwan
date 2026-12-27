import { describe, expect, it } from "vitest";

import { busyByOption, type BusyTime } from "./busy";
import type { EventTime, Repeat } from "./recurrence";

const timed = (from: string, to: string): EventTime => ({
  allDay: false,
  startsAt: new Date(from),
  endsAt: new Date(to),
  tz: "Asia/Bangkok",
});
const day = (startDate: string, endDate = startDate): EventTime => ({
  allDay: true,
  startDate,
  endDate,
});
const busy = (time: EventTime, over: Partial<BusyTime> = {}): BusyTime => ({
  userId: "pim",
  timeZone: "Asia/Bangkok",
  time,
  repeat: null,
  ...over,
});
/** 19:00 to 22:00 in Bangkok on 5 March. */
const evening = timed("2027-03-05T12:00:00Z", "2027-03-05T15:00:00Z");
const isBusy = (option: EventTime, entry: BusyTime) =>
  busyByOption([{ id: "a", time: option }], [entry])
    .get("a")!
    .has(entry.userId);

describe("busy at an offered date", () => {
  it("is so when the times overlap, not when one ends as the other starts", () => {
    expect(isBusy(evening, busy(timed("2027-03-05T14:00:00Z", "2027-03-05T16:00:00Z")))).toBe(true);
    expect(isBusy(evening, busy(timed("2027-03-05T10:00:00Z", "2027-03-05T12:00:00Z")))).toBe(
      false,
    );
    expect(isBusy(evening, busy(timed("2027-03-05T15:00:00Z", "2027-03-05T16:00:00Z")))).toBe(
      false,
    );
  });

  it("counts an event with no length at its instant", () => {
    expect(isBusy(evening, busy(timed("2027-03-05T12:00:00Z", "2027-03-05T12:00:00Z")))).toBe(true);
    expect(isBusy(evening, busy(timed("2027-03-05T15:00:00Z", "2027-03-05T15:00:00Z")))).toBe(
      false,
    );
  });

  it("reads an all-day date as the whole day where that person is", () => {
    const lateInBangkok = timed("2027-03-05T16:00:00Z", "2027-03-05T16:30:00Z");
    expect(isBusy(lateInBangkok, busy(day("2027-03-05")))).toBe(true);
    // 16:00 UTC is already the 6th in Auckland.
    expect(isBusy(lateInBangkok, busy(day("2027-03-05"), { timeZone: "Pacific/Auckland" }))).toBe(
      false,
    );
    expect(isBusy(day("2027-03-06", "2027-03-07"), busy(day("2027-03-07")))).toBe(true);
    expect(isBusy(day("2027-03-06"), busy(day("2027-03-05")))).toBe(false);
    expect(isBusy(day("2027-03-05"), busy(evening))).toBe(true);
  });

  it("follows a repeating event to the date", () => {
    const weekly: Repeat = { frequency: "weekly", interval: 1, end: { kind: "never" } };
    const fridays = busy(timed("2027-02-05T12:00:00Z", "2027-02-05T13:00:00Z"), { repeat: weekly });
    expect(isBusy(evening, fridays)).toBe(true);
    expect(isBusy(day("2027-03-06"), fridays)).toBe(false);
  });

  it("lists each person once per date, and nobody for a free one", () => {
    const options = [
      { id: "a", time: evening },
      { id: "b", time: day("2027-03-09") },
    ];
    const found = busyByOption(options, [busy(evening), busy(day("2027-03-05"))]);
    expect([...found.get("a")!]).toEqual(["pim"]);
    expect(found.get("b")!.size).toBe(0);
  });
});
