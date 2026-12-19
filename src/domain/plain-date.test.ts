import { describe, expect, it } from "vitest";

import {
  addPlainDays,
  daysBetween,
  daysInMonth,
  eachPlainDate,
  formatPlainDate,
  isoWeekday,
  isPlainDate,
  monthIndex,
  monthIndexParts,
  plainDateParts,
} from "./plain-date";

describe("isPlainDate", () => {
  it("accepts a real day and rejects one Date would roll over", () => {
    expect(isPlainDate("2027-02-28")).toBe(true);
    expect(isPlainDate("2027-02-30")).toBe(false);
    expect(isPlainDate("2027-2-3")).toBe(false);
    expect(isPlainDate("2027-02-03T00:00")).toBe(false);
  });
});

describe("adding and counting days", () => {
  it("crosses a month and a year end", () => {
    expect(addPlainDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addPlainDays("2027-03-01", -1)).toBe("2027-02-28");
  });
  it("counts forward and backward", () => {
    expect(daysBetween("2026-12-17", "2026-12-20")).toBe(3);
    expect(daysBetween("2026-12-20", "2026-12-17")).toBe(-3);
    expect(daysBetween("2027-02-28", "2027-03-01")).toBe(1);
  });
});

describe("isoWeekday", () => {
  it("is 1 for Monday and 7 for Sunday", () => {
    expect(isoWeekday("2026-12-21")).toBe(1);
    expect(isoWeekday("2026-12-20")).toBe(7);
  });
});

describe("months", () => {
  it("knows leap years", () => {
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(daysInMonth(2027, 2)).toBe(28);
    expect(daysInMonth(2027, 4)).toBe(30);
  });
  it("numbers months so a loop can step over a year end", () => {
    expect(monthIndexParts(monthIndex("2026-12-15") + 1)).toEqual({ year: 2027, month: 1 });
  });
});

describe("parts and formatting", () => {
  it("round-trips", () => {
    expect(plainDateParts("2027-03-04")).toEqual({ year: 2027, month: 3, day: 4 });
    expect(formatPlainDate(2027, 3, 4)).toBe("2027-03-04");
  });
  it("refuses text that is not a date", () => {
    expect(() => plainDateParts("tomorrow")).toThrow(RangeError);
  });
});

describe("eachPlainDate", () => {
  it("includes both ends", () => {
    expect(eachPlainDate("2026-12-30", "2027-01-01")).toEqual([
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
    ]);
  });
  it("refuses a span of decades instead of building it", () => {
    expect(() => eachPlainDate("2026-01-01", "9999-12-31")).toThrow(RangeError);
  });
  it("is empty when the end is before the start", () => {
    expect(eachPlainDate("2027-01-02", "2027-01-01")).toEqual([]);
  });
});
