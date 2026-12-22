import { requireSession } from "@/features/auth/server/request";
import { deletePlanSchema, updatePlanSchema } from "@/features/plans/schema";
import { deletePlan, getPlan, updatePlan } from "@/features/plans/server/service";
import { AppError } from "@/lib/errors";
import { readJson, route } from "@/lib/http";

type Context = { params: Promise<{ id: string }> };

export const GET = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  const { id } = await params;
  return Response.json({ plan: await getPlan(deps.db, user, id, deps.clock.now()) });
});

export const PATCH = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  const input = await readJson(request, updatePlanSchema);
  const { id } = await params;
  return Response.json({ plan: await updatePlan(deps.db, user, id, input, deps.clock.now()) });
});

export const DELETE = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  const { id } = await params;
  const parsed = deletePlanSchema.safeParse({
    keepTodos: new URL(request.url).searchParams.get("keep_todos") ?? undefined,
  });
  if (!parsed.success) throw new AppError("VALIDATION");
  const keep = parsed.data.keepTodos === "true";
  await deletePlan(deps.db, user, id, keep, deps.clock.now());
  return Response.json({});
});
