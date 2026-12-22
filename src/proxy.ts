import { type NextRequest, NextResponse } from "next/server";

import { SESSION_COOKIE, sessionCookieOptions } from "@/features/auth/server/cookie";
import { env } from "@/lib/env";

/** Keeps the cookie rolling with the session; Server Components cannot set cookies. */
export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  const session = request.cookies.get(SESSION_COOKIE)?.value;
  if (session) {
    response.cookies.set(SESSION_COOKIE, session, sessionCookieOptions(env().APP_URL));
  }
  return response;
}

export const config = {
  matcher: ["/((?!api|_next|mascots|icons|favicon).*)"],
};
