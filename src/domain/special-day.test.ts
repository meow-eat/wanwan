import { describe, expect, it } from "vitest";

import { isSpecialDayOn, nextSpecialDayDate, specialDayDates } from "./special-day";

describe("specialDayDates", () => {
  it("repeats a birthday every year on the same day", () => {
    const birthday = { date: "2000-02-14", repeat: "yearly" } as const;
    expect(specialDayDates(birthday, "2026-01-01", "2028-12-31")).toEqual([
      "2026-02-14",
      "2027-02-14",
      "2028-02-14",
    ]);
  });

  it("never shows before the day it was set for", () => {
    const rule = { date: "2027-02-14", repeat: "yearly" } as const;
    expect(specialDayDates(rule, "2025-01-01", "2026-12-31")).toEqual([]);
  });

  it("is one day only when it does not repeat", () => {
    const once = { date: "2027-05-01", repeat: "once" } as const;
    expect(specialDayDates(once, "2027-01-01", "2028-12-31")).toEqual(["2027-05-01"]);
    expect(specialDayDates(once, "2027-05-02", "2027-12-31")).toEqual([]);
  });

  it("puts a monthly 31st on the last day of shorter months", () => {
    const rule = { date: "2027-01-31", repeat: "monthly" } as const;
    expect(specialDayDates(rule, "2027-01-01", "2027-06-30")).toEqual([
      "2027-01-31",
      "2027-02-28",
      "2027-03-31",
      "2027-04-30",
      "2027-05-31",
      "2027-06-30",
    ]);
  });

  it("uses 29 February in a leap year", () => {
    const rule = { date: "2027-01-31", repeat: "monthly" } as const;
    expect(specialDayDates(rule, "2028-02-01", "2028-02-29")).toEqual(["2028-02-29"]);
  });

  it("puts a yearly 29 February on the 28th in a common year", () => {
    const rule = { date: "2024-02-29", repeat: "yearly" } as const;
    expect(specialDayDates(rule, "2025-01-01", "2028-12-31")).toEqual([
      "2025-02-28",
      "2026-02-28",
      "2027-02-28",
      "2028-02-29",
    ]);
  });

  it("crosses a year end in a monthly window", () => {
    const rule = { date: "2026-11-15", repeat: "monthly" } as const;
    expect(specialDayDates(rule, "2026-12-01", "2027-01-31")).toEqual(["2026-12-15", "2027-01-15"]);
  });
});

describe("isSpecialDayOn", () => {
  it("asks about one day", () => {
    const rule = { date: "2000-02-14", repeat: "yearly" } as const;
    expect(isSpecialDayOn(rule, "2027-02-14")).toBe(true);
    expect(isSpecialDayOn(rule, "2027-02-15")).toBe(false);
  });
});

describe("nextSpecialDayDate", () => {
  it("is today when the day is today", () => {
    expect(nextSpecialDayDate({ date: "1995-02-14", repeat: "yearly" }, "2027-02-14")).toBe(
      "2027-02-14",
    );
  });

  it("rolls a yearly day over to next year once it has passed", () => {
    expect(nextSpecialDayDate({ date: "1995-02-14", repeat: "yearly" }, "2027-02-15")).toBe(
      "2028-02-14",
    );
  });

  it("finds the last day of a short month for a monthly 31st", () => {
    expect(nextSpecialDayDate({ date: "2026-01-31", repeat: "monthly" }, "2027-02-10")).toBe(
      "2027-02-28",
    );
  });

  it("is null for a once day in the past and the day itself when it is ahead", () => {
    expect(nextSpecialDayDate({ date: "2027-01-01", repeat: "once" }, "2027-02-01")).toBeNull();
    expect(nextSpecialDayDate({ date: "2027-05-01", repeat: "once" }, "2027-02-01")).toBe(
      "2027-05-01",
    );
  });
});
