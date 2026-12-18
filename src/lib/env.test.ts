import { describe, expect, it } from "vitest";

import { testEnv } from "../test/env";
import { envSchema } from "./env";

describe("environment", () => {
  it("refuses Turnstile without keys", () => {
    const result = envSchema.safeParse({
      ...testEnv("http://localhost"),
      TURNSTILE_ENABLED: "true",
    });
    expect(result.error?.issues.map((i) => i.path[0])).toEqual([
      "TURNSTILE_SITE_KEY",
      "TURNSTILE_SECRET",
    ]);
  });
});
