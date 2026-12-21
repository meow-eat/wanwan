import { requireSession } from "@/features/auth/server/request";
import { reorderTodosSchema } from "@/features/todos/schema";
import { reorderTodos } from "@/features/todos/server/service";
import { readJson, route } from "@/lib/http";

export const PUT = route(async (request) => {
  const { deps, user } = await requireSession(request);
  const input = await readJson(request, reorderTodosSchema);
  return Response.json({ todos: await reorderTodos(deps.db, user, input, deps.clock.now()) });
});
