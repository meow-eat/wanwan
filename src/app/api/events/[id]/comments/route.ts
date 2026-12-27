import { requireSession } from "@/features/auth/server/request";
import { commentSchema } from "@/features/comments/schema";
import { addComment, listComments } from "@/features/comments/server/service";
import { readJson, route } from "@/lib/http";

type Context = { params: Promise<{ id: string }> };

export const GET = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  const { id } = await params;
  const cursor = new URL(request.url).searchParams.get("cursor") ?? undefined;
  return Response.json(await listComments(deps.db, user.id, id, deps.clock.now(), cursor));
});

export const POST = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  const input = await readJson(request, commentSchema);
  const { id } = await params;
  const page = await addComment(deps.db, user.id, id, input, deps.clock.now());
  return Response.json(page, { status: 201 });
});
