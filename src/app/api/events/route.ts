import { requireSession } from "@/features/auth/server/request";
import { createEventSchema, listEventsSchema } from "@/features/events/schema";
import { createEvent, listEvents } from "@/features/events/server/service";
import { AppError } from "@/lib/errors";
import { readJson, route } from "@/lib/http";

export const GET = route(async (request) => {
  const { deps, user } = await requireSession(request);
  const params = new URL(request.url).searchParams;
  const parsed = listEventsSchema.safeParse({
    from: params.get("from") ?? undefined,
    to: params.get("to") ?? undefined,
    groupId: params.get("group") ?? undefined,
  });
  if (!parsed.success) throw new AppError("VALIDATION", { fields: { from: "invalid" } });
  return Response.json({ events: await listEvents(deps.db, user, parsed.data, deps.clock.now()) });
});

export const POST = route(async (request) => {
  const { deps, user } = await requireSession(request);
  const input = await readJson(request, createEventSchema);
  const event = await createEvent(deps.db, user, input, deps.clock.now());
  return Response.json({ event }, { status: 201 });
});
