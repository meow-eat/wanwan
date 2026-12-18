import { describe, expect, it } from "vitest";

import { archiveDeadline } from "./archive";
import { formatDay } from "./timezone";

describe("archiveDeadline", () => {
  it("is 30 days after 1 March, on 31 March", () => {
    const deadline = archiveDeadline(new Date("2027-03-01T10:00:00Z"), 30);
    expect(deadline.toISOString()).toBe("2027-03-31T10:00:00.000Z");
  });
});

describe("formatDay", () => {
  it("uses the viewer's time zone for the date", () => {
    const late = new Date("2027-03-31T20:00:00Z");
    expect(formatDay(late, "Asia/Bangkok")).toBe("1 Apr 2027");
    expect(formatDay(late, "UTC")).toBe("31 Mar 2027");
  });
});
