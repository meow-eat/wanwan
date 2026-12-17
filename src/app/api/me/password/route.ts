import { changePasswordSchema } from "@/features/account/schema";
import { changePassword } from "@/features/account/server/service";
import { requireSession } from "@/features/auth/server/request";
import { readJson, route } from "@/lib/http";

export const POST = route(async (request) => {
  const { deps, user, sessionId } = await requireSession(request);
  const input = await readJson(request, changePasswordSchema);
  await changePassword(deps, { user, sessionId }, input);
  return Response.json({});
});
