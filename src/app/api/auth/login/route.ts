import { loginSchema } from "@/features/auth/schema";
import { sessionSetCookie } from "@/features/auth/server/cookie";
import { authDeps } from "@/features/auth/server/deps";
import { requestMeta } from "@/features/auth/server/request";
import { login } from "@/features/auth/server/service";
import { env } from "@/lib/env";
import { readJson, route } from "@/lib/http";

export const POST = route(async (request) => {
  const input = await readJson(request, loginSchema);
  const { cookie } = await login(authDeps(), input, requestMeta(request));
  return Response.json({}, { headers: { "set-cookie": sessionSetCookie(cookie, env().APP_URL) } });
});
