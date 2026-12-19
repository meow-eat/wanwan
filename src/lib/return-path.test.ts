import { describe, expect, it } from "vitest";

import { safeReturnPath, withNext } from "./return-path";

describe("safeReturnPath", () => {
  it("keeps a path on this site", () => {
    expect(safeReturnPath("/join/abc_DEF-123")).toBe("/join/abc_DEF-123");
    expect(safeReturnPath("/groups?x=1")).toBe("/groups?x=1");
  });

  it.each([
    "//evil.example",
    "/\\evil.example",
    "https://evil.example",
    "javascript:alert(1)",
    "evil",
    "",
    undefined,
    42,
  ])("refuses %s", (value) => {
    expect(safeReturnPath(value)).toBeUndefined();
  });
});

describe("withNext", () => {
  it("encodes the path, or leaves the link alone", () => {
    expect(withNext("/login", "/join/a")).toBe("/login?next=%2Fjoin%2Fa");
    expect(withNext("/login", undefined)).toBe("/login");
  });
});
