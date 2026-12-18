import pino from "pino";

/**
 * Never pass request bodies, usernames or other personal data to the logger. Reads `LOG_LEVEL`
 * directly because the logger must still work when `env()` itself fails to parse.
 */
export const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  redact: ["password", "newPassword", "recoveryCode", "token", "*.password", "*.token"],
});

/**
 * Only the call sites. Database error messages carry query parameters (names, password hashes), so
 * the message is cut out first and nothing but `at ...` lines survive.
 */
export function stackFrames(stack = "", message = ""): string[] {
  const afterMessage = message ? stack.slice(stack.indexOf(message) + message.length) : stack;
  return afterMessage
    .split("\n")
    .filter((line) => /^\s+at /.test(line))
    .slice(0, 5);
}
