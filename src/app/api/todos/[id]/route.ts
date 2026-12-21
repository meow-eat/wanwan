import { requireSession } from "@/features/auth/server/request";
import { updateTodoSchema } from "@/features/todos/schema";
import { deleteTodo, getTodo, updateTodo } from "@/features/todos/server/service";
import { readJson, route } from "@/lib/http";

type Context = { params: Promise<{ id: string }> };

export const GET = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  const { id } = await params;
  return Response.json({ todo: await getTodo(deps.db, user, id, deps.clock.now()) });
});

export const PATCH = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  const input = await readJson(request, updateTodoSchema);
  const { id } = await params;
  return Response.json({ todo: await updateTodo(deps.db, user, id, input, deps.clock.now()) });
});

export const DELETE = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  const { id } = await params;
  await deleteTodo(deps.db, user, id, deps.clock.now());
  return Response.json({});
});
