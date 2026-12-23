import { requireSession } from "@/features/auth/server/request";
import { rsvpSchema } from "@/features/rsvp/schema";
import { setRsvp } from "@/features/rsvp/server/service";
import { readJson, route } from "@/lib/http";

type Context = { params: Promise<{ id: string }> };

export const PUT = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  const input = await readJson(request, rsvpSchema);
  const { id } = await params;
  return Response.json({ rsvp: await setRsvp(deps.db, user.id, id, input, deps.clock.now()) });
});
