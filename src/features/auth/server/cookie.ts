import { config } from "@/config";
import { sessionMaxAgeSeconds } from "@/domain/session";

export const SESSION_COOKIE = "wanwan_session";

const sameSiteName = { lax: "Lax", strict: "Strict", none: "None" } as const;

export function sessionCookieOptions(appUrl: string) {
  return {
    httpOnly: true,
    // Plain-HTTP LAN testing must still be able to sign in; real hosts use https.
    secure: appUrl.startsWith("https:"),
    sameSite: "lax" as keyof typeof sameSiteName,
    path: "/",
    maxAge: sessionMaxAgeSeconds(config.session.ttlDays),
  };
}

/**
 * `Set-Cookie` header value; pass null to clear. Built from `sessionCookieOptions` so the header
 * and the cookie set in `proxy.ts` cannot drift apart.
 */
export function sessionSetCookie(value: string | null, appUrl: string): string {
  const { httpOnly, secure, sameSite, path, maxAge } = sessionCookieOptions(appUrl);
  return [
    `${SESSION_COOKIE}=${value ?? ""}`,
    `Path=${path}`,
    httpOnly && "HttpOnly",
    `SameSite=${sameSiteName[sameSite]}`,
    `Max-Age=${value ? maxAge : 0}`,
    secure && "Secure",
  ]
    .filter(Boolean)
    .join("; ");
}
