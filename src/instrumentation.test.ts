import { afterEach, describe, expect, it, vi } from "vitest";

import { register } from "./instrumentation";

describe("instrumentation", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  // `proxy.ts` calls env() on every request, so a bad configuration must stop the app at boot.
  it("fails at start-up when the configuration is invalid", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    vi.stubEnv("APP_URL", "not a url");
    await expect(register()).rejects.toThrow();
  });
});
