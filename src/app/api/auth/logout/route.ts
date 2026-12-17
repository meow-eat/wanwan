import { sessionSetCookie } from "@/features/auth/server/cookie";
import { requireSession } from "@/features/auth/server/request";
import { logout } from "@/features/auth/server/service";
import { env } from "@/lib/env";
import { route } from "@/lib/http";

export const POST = route(async (request) => {
  const { deps, sessionId } = await requireSession(request);
  await logout(deps, sessionId);
  return Response.json({}, { headers: { "set-cookie": sessionSetCookie(null, env().APP_URL) } });
});
