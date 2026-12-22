import { requireSession } from "@/features/auth/server/request";
import { createPlanSchema, listPlansSchema } from "@/features/plans/schema";
import { createPlan, listPlans } from "@/features/plans/server/service";
import { AppError } from "@/lib/errors";
import { readJson, route } from "@/lib/http";

export const GET = route(async (request) => {
  const { deps, user } = await requireSession(request);
  const params = new URL(request.url).searchParams;
  const parsed = listPlansSchema.safeParse({
    status: params.get("status") ?? undefined,
    cursor: params.get("cursor") ?? undefined,
  });
  if (!parsed.success) throw new AppError("VALIDATION");
  return Response.json(await listPlans(deps.db, user, parsed.data, deps.clock.now()));
});

export const POST = route(async (request) => {
  const { deps, user } = await requireSession(request);
  const input = await readJson(request, createPlanSchema);
  const plan = await createPlan(deps.db, user, input, deps.clock.now());
  return Response.json({ plan }, { status: 201 });
});
