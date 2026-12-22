import { requireSession } from "@/features/auth/server/request";
import { createTodoSchema, listTodosSchema } from "@/features/todos/schema";
import { createTodo, listTodos } from "@/features/todos/server/service";
import { AppError } from "@/lib/errors";
import { readJson, route } from "@/lib/http";

export const GET = route(async (request) => {
  const { deps, user } = await requireSession(request);
  const parsed = listTodosSchema.safeParse({
    date: new URL(request.url).searchParams.get("date") ?? undefined,
  });
  if (!parsed.success) throw new AppError("VALIDATION", { fields: { date: "invalid" } });
  const todos = await listTodos(deps.db, user, parsed.data.date, deps.clock.now());
  return Response.json({ todos });
});

export const POST = route(async (request) => {
  const { deps, user } = await requireSession(request);
  const input = await readJson(request, createTodoSchema);
  const todo = await createTodo(deps.db, user, input, deps.clock.now());
  return Response.json({ todo }, { status: 201 });
});
