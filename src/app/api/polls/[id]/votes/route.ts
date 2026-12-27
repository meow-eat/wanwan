import { requireSession } from "@/features/auth/server/request";
import { votesSchema } from "@/features/poll/schema";
import { setVotes } from "@/features/poll/server/vote-service";
import { readJson, route } from "@/lib/http";

type Context = { params: Promise<{ id: string }> };

export const PUT = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  const input = await readJson(request, votesSchema);
  const { id } = await params;
  return Response.json({ board: await setVotes(deps.db, user, id, input, deps.clock.now()) });
});
