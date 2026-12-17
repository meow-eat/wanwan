import { newRecoveryCodeSchema } from "@/features/account/schema";
import { regenerateRecoveryCode } from "@/features/account/server/service";
import { requireSession } from "@/features/auth/server/request";
import { readJson, route } from "@/lib/http";

export const POST = route(async (request) => {
  const { deps, user, sessionId } = await requireSession(request);
  const input = await readJson(request, newRecoveryCodeSchema);
  return Response.json(await regenerateRecoveryCode(deps, { user, sessionId }, input));
});
