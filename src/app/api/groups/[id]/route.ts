import { requireSession } from "@/features/auth/server/request";
import { updateGroupSchema } from "@/features/groups/schema";
import { getGroup, updateGroup } from "@/features/groups/server/service";
import { readJson, route } from "@/lib/http";

type Context = { params: Promise<{ id: string }> };

export const GET = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  return Response.json({ group: await getGroup(deps.db, user.id, (await params).id) });
});

export const PATCH = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  const input = await readJson(request, updateGroupSchema);
  const { id } = await params;
  const group = await updateGroup(deps.db, user.id, id, input, deps.clock.now());
  return Response.json({ group });
});
