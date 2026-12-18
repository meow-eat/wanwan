import { describe, expect, it } from "vitest";

import { formatDay } from "./timezone";

describe("formatDay", () => {
  it("uses the viewer's time zone for the date", () => {
    const late = new Date("2027-03-31T20:00:00Z");
    expect(formatDay(late, "Asia/Bangkok")).toBe("1 Apr 2027");
    expect(formatDay(late, "UTC")).toBe("31 Mar 2027");
  });
});
