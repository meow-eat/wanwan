import { requireSession } from "@/features/auth/server/request";
import { removeGroupSchema, updateGroupSchema } from "@/features/groups/schema";
import { deleteGroup, getGroup, updateGroup } from "@/features/groups/server/service";
import { readJson, readOptionalJson, route } from "@/lib/http";

type Context = { params: Promise<{ id: string }> };

export const GET = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  return Response.json({
    group: await getGroup(deps.db, user.id, (await params).id, deps.clock.now()),
  });
});

export const PATCH = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  const input = await readJson(request, updateGroupSchema);
  const { id } = await params;
  const group = await updateGroup(deps.db, user.id, id, input, deps.clock.now());
  return Response.json({ group });
});

/** A friends group is archived by its owner; My person is removed with the typed word. */
export const DELETE = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  const { confirm } = await readOptionalJson(request, removeGroupSchema);
  const { id } = await params;
  return Response.json(await deleteGroup(deps.db, user.id, id, deps.clock.now(), confirm));
});
