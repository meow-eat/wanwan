import { describe, expect, it } from "vitest";

import { diskUsedPercent } from "./disk";

describe("diskUsedPercent", () => {
  it("rounds the used share", () => {
    expect(diskUsedPercent(1000, 250)).toBe(75);
    expect(diskUsedPercent(1000, 1000)).toBe(0);
  });

  it("treats a disk with no blocks as full instead of returning NaN", () => {
    expect(diskUsedPercent(0, 0)).toBe(100);
  });
});
