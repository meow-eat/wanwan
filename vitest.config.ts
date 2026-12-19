import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

import { testEnv } from "./src/test/env.ts";

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: { "@": path("./src"), "server-only": path("./src/test/empty.ts") },
  },
  test: {
    include: ["src/**/*.test.ts"],
    // Integration tests share one database and truncate it, so files take turns.
    fileParallelism: false,
    globalSetup: "./src/test/reset-db.ts",
    env: testEnv("http://localhost:3000"),
    coverage: {
      // Screens and components are exercised by Playwright.
      include: ["src/domain/**", "src/lib/**", "src/features/**/server/**", "src/app/api/**"],
      exclude: [
        "**/*.test.ts",
        "src/lib/tokens.ts",
        "src/lib/use-api-form.ts",
        "src/lib/api-client.ts",
        "src/features/auth/server/current-user.ts",
        "src/features/auth/server/site-key.ts",
      ],
      thresholds: { lines: 70, statements: 70, "src/domain/**": { lines: 90, statements: 90 } },
    },
  },
});
