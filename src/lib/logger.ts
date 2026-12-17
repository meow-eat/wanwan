import pino from "pino";

/** Never pass request bodies, usernames or other personal data to the logger. */
export const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  redact: ["password", "newPassword", "recoveryCode", "token", "*.password", "*.token"],
});
