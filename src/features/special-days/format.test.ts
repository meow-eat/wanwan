import { describe, expect, it } from "vitest";

import { describeSpecialDay, formatDayWithYear } from "./format";

describe("describeSpecialDay", () => {
  it("writes a yearly birthday without its year", () => {
    expect(describeSpecialDay({ date: "1995-11-10", repeat: "yearly", kind: "birthday" })).toBe(
      "Nov 10 · yearly",
    );
  });

  it("writes the year of an anniversary and of a day that happens once", () => {
    expect(describeSpecialDay({ date: "2024-11-30", repeat: "yearly", kind: "anniversary" })).toBe(
      "Nov 30, 2024 · yearly",
    );
    expect(describeSpecialDay({ date: "2027-05-01", repeat: "once", kind: "other" })).toBe(
      "May 1, 2027 · once",
    );
  });

  it("says which day of the month for a monthly day", () => {
    expect(describeSpecialDay({ date: "2024-10-30", repeat: "monthly", kind: "other" })).toBe(
      "Every 30th · monthly",
    );
    expect(describeSpecialDay({ date: "2024-10-22", repeat: "monthly", kind: "other" })).toBe(
      "Every 22nd · monthly",
    );
    expect(describeSpecialDay({ date: "2024-10-11", repeat: "monthly", kind: "other" })).toBe(
      "Every 11th · monthly",
    );
  });

  it("does not shift a date by the time zone of the machine", () => {
    expect(formatDayWithYear("2027-01-01")).toBe("Jan 1, 2027");
  });
});
