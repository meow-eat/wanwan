import { describe, expect, it } from "vitest";

import { isWebUrl } from "./web-url";

describe("isWebUrl", () => {
  it("accepts http and https", () => {
    expect(isWebUrl("https://example.com/a?b=1")).toBe(true);
    expect(isWebUrl("http://localhost:3000")).toBe(true);
  });

  it("refuses other schemes and text that is not an address", () => {
    expect(isWebUrl("javascript:alert(1)")).toBe(false);
    expect(isWebUrl("data:text/html,hi")).toBe(false);
    expect(isWebUrl("ftp://example.com")).toBe(false);
    expect(isWebUrl("example.com")).toBe(false);
    expect(isWebUrl("")).toBe(false);
  });
});
