import { config } from "@/config";

export const SESSION_COOKIE = "wanwan_session";

export function sessionCookieOptions(appUrl: string) {
  return {
    httpOnly: true,
    // Plain-HTTP LAN testing must still be able to sign in; real hosts use https.
    secure: appUrl.startsWith("https:"),
    sameSite: "lax" as const,
    path: "/",
    maxAge: config.session.ttlDays * 24 * 60 * 60,
  };
}

/** `Set-Cookie` header value; pass null to clear. */
export function sessionSetCookie(value: string | null, appUrl: string): string {
  const { maxAge, secure } = sessionCookieOptions(appUrl);
  return [
    `${SESSION_COOKIE}=${value ?? ""}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${value ? maxAge : 0}`,
    secure ? "Secure" : "",
  ]
    .filter(Boolean)
    .join("; ");
}
