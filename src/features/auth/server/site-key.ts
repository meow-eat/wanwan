import "server-only";

import { env } from "@/lib/env";

export function turnstileSiteKey(): string {
  return env().TURNSTILE_ENABLED ? env().TURNSTILE_SITE_KEY : "";
}
