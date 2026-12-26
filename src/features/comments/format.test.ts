import { describe, expect, it } from "vitest";

import { formatCommentTime } from "./format";

const now = new Date("2027-03-05T12:00:00Z");
const at = (iso: string) => formatCommentTime(iso, "Asia/Bangkok", now);

describe("formatCommentTime", () => {
  it("writes the clock today, the day before that, and the year for an older one", () => {
    expect(at("2027-03-05T03:30:00Z")).toBe("10:30");
    expect(at("2027-03-04T03:30:00Z")).toBe("Mar 4");
    expect(at("2026-12-19T03:30:00Z")).toBe("Dec 19, 2026");
  });

  it("uses the viewer's day, not the UTC one", () => {
    expect(at("2027-03-04T18:00:00Z")).toBe("01:00");
  });
});
