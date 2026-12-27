import { requireSession } from "@/features/auth/server/request";
import { pickSchema } from "@/features/poll/schema";
import { pickDate } from "@/features/poll/server/vote-service";
import { readJson, route } from "@/lib/http";

type Context = { params: Promise<{ id: string }> };

export const POST = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  const input = await readJson(request, pickSchema);
  const { id } = await params;
  return Response.json({ event: await pickDate(deps.db, user, id, input, deps.clock.now()) });
});
