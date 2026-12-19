import { describe, expect, it } from "vitest";

import { formatBytes } from "./format-bytes";

describe("formatBytes", () => {
  it("uses MB with one decimal under 10 MB", () => {
    expect(formatBytes(18 * 1024 * 1024)).toBe("18 MB");
    expect(formatBytes(1.44 * 1024 * 1024)).toBe("1.4 MB");
  });
  it("uses KB below 1 MB and never shows 0", () => {
    expect(formatBytes(320 * 1024)).toBe("320 KB");
    expect(formatBytes(10)).toBe("1 KB");
  });
});
