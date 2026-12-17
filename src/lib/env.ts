import { z } from "zod";

const schema = z.object({
  APP_URL: z.url(),
  DATABASE_URL: z.string().min(1),
  SESSION_SECRET: z.string().min(32),
  UPLOAD_DIR: z.string().min(1).default("./uploads"),
  TURNSTILE_ENABLED: z.stringbool().default(true),
  TURNSTILE_SITE_KEY: z.string().default(""),
  TURNSTILE_SECRET: z.string().default(""),
  CLIENT_IP_HEADER: z.string().default("x-forwarded-for"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "silent"]).default("info"),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

/** Read lazily so `next build` works without runtime configuration. */
export function env(): Env {
  cached ??= schema.parse(process.env);
  return cached;
}
