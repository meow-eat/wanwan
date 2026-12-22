import { type NextRequest, NextResponse } from "next/server";

import { SESSION_COOKIE, sessionCookieOptions } from "@/features/auth/server/cookie";
import { env } from "@/lib/env";
import { contentSecurityPolicy } from "@/lib/security-headers";

/**
 * Sets the content security policy, and keeps the cookie rolling with the session (Server
 * Components cannot set cookies).
 */
export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  // The build mode, not configuration: the dev server needs eval, a production build never does.
  // eslint-disable-next-line no-restricted-properties
  const policy = contentSecurityPolicy(nonce, { dev: process.env.NODE_ENV === "development" });
  // Next reads the nonce from the request's own policy and puts it on the scripts it renders.
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", policy);
  const session = request.cookies.get(SESSION_COOKIE)?.value;
  if (session) {
    response.cookies.set(SESSION_COOKIE, session, sessionCookieOptions(env().APP_URL));
  }
  return response;
}

export const config = {
  matcher: ["/((?!api|_next|mascots|icons|favicon).*)"],
};
