import { describe, expect, it } from "vitest";

import { addDays, daysLeft } from "./days";

describe("addDays", () => {
  it("is 30 days after 1 March, on 31 March", () => {
    const deadline = addDays(new Date("2027-03-01T10:00:00Z"), 30);
    expect(deadline.toISOString()).toBe("2027-03-31T10:00:00.000Z");
  });
});

describe("daysLeft", () => {
  const until = new Date("2027-01-17T10:00:00Z");
  it("counts whole days and rounds a part of a day up", () => {
    expect(daysLeft(until, new Date("2026-12-19T10:00:00Z"))).toBe(29);
    expect(daysLeft(until, new Date("2027-01-17T09:00:00Z"))).toBe(1);
  });
  it("is never negative", () => {
    expect(daysLeft(until, new Date("2027-02-01T00:00:00Z"))).toBe(0);
  });
});
