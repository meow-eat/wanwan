import "server-only";

import { AppError } from "@/lib/errors";
import { clientIp, readCookie } from "@/lib/http";

import { SESSION_COOKIE } from "./cookie";
import { authDeps } from "./deps";
import { resolveSession } from "./sessions";

export function requestMeta(request: Request) {
  return { ip: clientIp(request), userAgent: request.headers.get("user-agent") };
}

export async function requireSession(request: Request) {
  const deps = authDeps();
  const session = await resolveSession(deps, readCookie(request, SESSION_COOKIE));
  if (!session) throw new AppError("UNAUTHENTICATED");
  return { deps, ...session };
}
