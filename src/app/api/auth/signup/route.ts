import { signupSchema } from "@/features/auth/schema";
import { sessionSetCookie } from "@/features/auth/server/cookie";
import { authDeps } from "@/features/auth/server/deps";
import { requestMeta } from "@/features/auth/server/request";
import { signup } from "@/features/auth/server/service";
import { env } from "@/lib/env";
import { readJson, route } from "@/lib/http";

export const POST = route(async (request) => {
  const input = await readJson(request, signupSchema);
  const { recoveryCode, cookie } = await signup(authDeps(), input, requestMeta(request));
  return Response.json(
    { recoveryCode },
    { status: 201, headers: { "set-cookie": sessionSetCookie(cookie, env().APP_URL) } },
  );
});
