import { describe, expect, it, vi } from "vitest";

import { clientIp, route } from "./http";
import { logger } from "./logger";

const request = (headers: Record<string, string> = {}) =>
  new Request("http://localhost:3000/api/test", { headers });

describe("error logging", () => {
  it("never logs the message, which can carry query parameters", async () => {
    const spy = vi.spyOn(logger, "error").mockImplementation(() => {});
    const handler = route(async () => {
      throw new Error("Failed query: insert into users\nparams: secret-name\n    at secret-line");
    });
    expect((await handler(request())).status).toBe(500);
    const logged = JSON.stringify(spy.mock.calls);
    expect(logged).not.toContain("secret");
    expect(logged).toContain("http.test.ts");
    spy.mockRestore();
  });
});

describe("client IP", () => {
  const forged = request({ "x-forwarded-for": "6.6.6.6, 1.2.3.4" });

  it("takes the value the trusted proxy added, not one the client sent", () => {
    expect(clientIp(forged, "x-forwarded-for")).toBe("1.2.3.4");
  });

  it("trusts no header when no proxy is configured", () => {
    expect(clientIp(forged, "")).toBe("unknown");
  });
});
