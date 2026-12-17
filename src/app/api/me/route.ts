import { updateMeSchema } from "@/features/account/schema";
import { updateProfile } from "@/features/account/server/repository";
import { requireSession } from "@/features/auth/server/request";
import { readJson, route } from "@/lib/http";

export const GET = route(async (request) => {
  const { user } = await requireSession(request);
  return Response.json({ user });
});

export const PATCH = route(async (request) => {
  const { deps, user } = await requireSession(request);
  const input = await readJson(request, updateMeSchema);
  await updateProfile(deps.db, user.id, input, deps.clock.now());
  return Response.json({ user: { ...user, ...input } });
});
