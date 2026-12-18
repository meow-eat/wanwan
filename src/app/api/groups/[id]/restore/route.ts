import { requireSession } from "@/features/auth/server/request";
import { restoreGroup } from "@/features/groups/server/service";
import { route } from "@/lib/http";

export const POST = route(async (request, { params }: { params: Promise<{ id: string }> }) => {
  const { deps, user } = await requireSession(request);
  const { id } = await params;
  return Response.json(await restoreGroup(deps.db, user.id, id, deps.clock.now()));
});
