import { requireSession } from "@/features/auth/server/request";
import { listGroups } from "@/features/groups/server/service";
import { route } from "@/lib/http";

export const GET = route(async (request) => {
  const { deps, user } = await requireSession(request);
  return Response.json({ groups: await listGroups(deps.db, user.id) });
});
