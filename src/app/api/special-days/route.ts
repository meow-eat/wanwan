import { requireSession } from "@/features/auth/server/request";
import { createSpecialDaySchema } from "@/features/special-days/schema";
import { createSpecialDay, listSpecialDays } from "@/features/special-days/server/service";
import { readJson, route } from "@/lib/http";

export const GET = route(async (request) => {
  const { deps, user } = await requireSession(request);
  return Response.json(await listSpecialDays(deps.db, user.id, deps.clock.now()));
});

export const POST = route(async (request) => {
  const { deps, user } = await requireSession(request);
  const input = await readJson(request, createSpecialDaySchema);
  const specialDay = await createSpecialDay(deps.db, user.id, input, deps.clock.now());
  return Response.json({ specialDay }, { status: 201 });
});
