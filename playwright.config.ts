import { defineConfig, devices } from "@playwright/test";

import { testEnv } from "./src/test/env";

const PORT = 3100;
const url = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  globalSetup: "./src/test/reset-db.ts",
  use: { baseURL: url, ...devices["Pixel 7"], trace: "retain-on-failure" },
  webServer: {
    command: "pnpm build && node scripts/start-standalone.mjs",
    url: `${url}/offline`,
    env: { ...testEnv(url), PORT: String(PORT), HOSTNAME: "localhost" },
    timeout: 240_000,
    reuseExistingServer: false,
  },
});
