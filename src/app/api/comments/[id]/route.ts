import { requireSession } from "@/features/auth/server/request";
import { deleteComment } from "@/features/comments/server/service";
import { route } from "@/lib/http";

type Context = { params: Promise<{ id: string }> };

export const DELETE = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  const { id } = await params;
  await deleteComment(deps.db, user.id, id, deps.clock.now());
  return Response.json({ ok: true });
});
