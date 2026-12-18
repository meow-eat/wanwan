import { requireSession } from "@/features/auth/server/request";
import { unpairDuo } from "@/features/duo/server/service";
import { unpairSchema, updateGroupSchema } from "@/features/groups/schema";
import { deleteGroup, getGroup, updateGroup } from "@/features/groups/server/service";
import { readJson, route } from "@/lib/http";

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

/** A friends group is archived; My person is removed with the typed word (see decisions/009). */
export const DELETE = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  const { id } = await params;
  const group = await getGroup(deps.db, user.id, id, deps.clock.now());
  if (group.kind !== "duo") {
    return Response.json(await deleteGroup(deps.db, user.id, id, deps.clock.now()));
  }
  await readJson(request, unpairSchema);
  await unpairDuo(deps, user.id, id);
  return Response.json({ ok: true });
});
