import { requireSession } from "@/features/auth/server/request";
import { updateEventSchema } from "@/features/events/schema";
import { deleteEvent, getEvent, updateEvent } from "@/features/events/server/service";
import { updatePollSchema } from "@/features/poll/schema";
import { updatePoll } from "@/features/poll/server/service";
import { readJsonEither, route } from "@/lib/http";

type Context = { params: Promise<{ id: string }> };

export const GET = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  const { id } = await params;
  return Response.json({ event: await getEvent(deps.db, user, id, deps.clock.now()) });
});

export const PATCH = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  const body = await readJsonEither(request, "polling", updatePollSchema, updateEventSchema);
  const { id } = await params;
  const now = deps.clock.now();
  const event = body.marked
    ? await updatePoll(deps.db, user, id, body.data, now)
    : await updateEvent(deps.db, user, id, body.data, now);
  return Response.json({ event });
});

export const DELETE = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  const { id } = await params;
  await deleteEvent(deps.db, user.id, id, deps.clock.now());
  return Response.json({});
});
