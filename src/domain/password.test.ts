import { describe, expect, it } from "vitest";

import { passwordChecks } from "./password";

describe("password checks", () => {
  it("passes at the minimum length", () => {
    expect(passwordChecks("1234567", { min: 8 }).length).toBe(false);
    expect(passwordChecks("12345678", { min: 8 }).length).toBe(true);
  });
});
