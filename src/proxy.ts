import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, sessionCookieOptions } from "@/features/auth/server/cookie";

/** Keeps the cookie rolling with the session; Server Components cannot set cookies. */
export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  const session = request.cookies.get(SESSION_COOKIE)?.value;
  if (session && process.env.APP_URL) {
    response.cookies.set(SESSION_COOKIE, session, sessionCookieOptions(process.env.APP_URL));
  }
  return response;
}

export const config = {
  matcher: ["/((?!api|_next|mascots|favicon).*)"],
};
