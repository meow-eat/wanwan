/** Shared by Vitest and Playwright. Points at the throwaway Postgres from compose (profile "test"). */
export const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ?? "postgres://wanwan:wanwan-test@localhost:5433/wanwan_test";

export function testEnv(appUrl: string): Record<string, string> {
  return {
    APP_URL: appUrl,
    DATABASE_URL: testDatabaseUrl,
    SESSION_SECRET: "test-secret-that-is-at-least-32-characters",
    TURNSTILE_ENABLED: "false",
    UPLOAD_DIR: "./uploads",
    LOG_LEVEL: "silent",
    // Tests stand in for a trusted proxy, so they can act as different addresses.
    CLIENT_IP_HEADER: "x-forwarded-for",
  };
}
