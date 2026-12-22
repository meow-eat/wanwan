import { requireSession } from "@/features/auth/server/request";
import { updateEventSchema } from "@/features/events/schema";
import { deleteEvent, getEvent, updateEvent } from "@/features/events/server/service";
import { readJson, route } from "@/lib/http";

type Context = { params: Promise<{ id: string }> };

export const GET = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  const { id } = await params;
  return Response.json({ event: await getEvent(deps.db, user, id, deps.clock.now()) });
});

export const PATCH = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  const input = await readJson(request, updateEventSchema);
  const { id } = await params;
  return Response.json({ event: await updateEvent(deps.db, user, id, input, deps.clock.now()) });
});

export const DELETE = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  const { id } = await params;
  await deleteEvent(deps.db, user.id, id, deps.clock.now());
  return Response.json({});
});
