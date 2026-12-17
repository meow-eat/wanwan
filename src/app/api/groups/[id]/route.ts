import { requireSession } from "@/features/auth/server/request";
import { getGroup } from "@/features/groups/server/service";
import { route } from "@/lib/http";

type Context = { params: Promise<{ id: string }> };

export const GET = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  return Response.json({ group: await getGroup(deps.db, user.id, (await params).id) });
});
