import { z } from "zod";

export const envSchema = z
  .object({
    APP_URL: z.url(),
    DATABASE_URL: z.string().min(1),
    SESSION_SECRET: z.string().min(32),
    UPLOAD_DIR: z.string().min(1).default("./uploads"),
    STORAGE_DRIVER: z.enum(["disk", "database"]).default("disk"),
    TURNSTILE_ENABLED: z.stringbool().default(true),
    TURNSTILE_SITE_KEY: z.string().default(""),
    TURNSTILE_SECRET: z.string().default(""),
    CLIENT_IP_HEADER: z.string().default(""),
    LOG_QUERIES: z.stringbool().default(false),
    LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "silent"]).default("info"),
  })
  .superRefine((value, context) => {
    if (!value.TURNSTILE_ENABLED) return;
    for (const key of ["TURNSTILE_SITE_KEY", "TURNSTILE_SECRET"] as const) {
      if (!value[key]) {
        context.addIssue({ code: "custom", path: [key], message: "required when Turnstile is on" });
      }
    }
  });

export type Env = z.infer<typeof envSchema>;

let cached: Env | undefined;

/** Read lazily so `next build` works without runtime configuration. */
export function env(): Env {
  cached ??= envSchema.parse(process.env);
  return cached;
}
