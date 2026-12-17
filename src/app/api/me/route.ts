import { updateMeSchema } from "@/features/account/schema";
import { updateMe } from "@/features/account/server/service";
import { requireSession } from "@/features/auth/server/request";
import { readJson, route } from "@/lib/http";

export const GET = route(async (request) => {
  const { user } = await requireSession(request);
  return Response.json({ user });
});

export const PATCH = route(async (request) => {
  const { deps, user, sessionId } = await requireSession(request);
  const input = await readJson(request, updateMeSchema);
  return Response.json({ user: await updateMe(deps, { user, sessionId }, input) });
});
