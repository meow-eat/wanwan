import "server-only";
import { logger } from "@/lib/logger";

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export type VerifyHuman = (token: string, ip: string) => Promise<boolean>;

export function turnstileVerifier(secret: string): VerifyHuman {
  return async (token, ip) => {
    if (!token) return false;
    try {
      const response = await fetch(VERIFY_URL, {
        method: "POST",
        body: new URLSearchParams({ secret, response: token, remoteip: ip }),
        signal: AbortSignal.timeout(5000),
      });
      const result = (await response.json()) as { success?: boolean };
      return result.success === true;
    } catch {
      logger.warn("Turnstile verification unavailable");
      return false;
    }
  };
}
