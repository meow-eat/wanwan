import { requireSession } from "@/features/auth/server/request";
import { updateSpecialDaySchema } from "@/features/special-days/schema";
import {
  deleteSpecialDay,
  getSpecialDay,
  updateSpecialDay,
} from "@/features/special-days/server/service";
import { readJson, route } from "@/lib/http";

type Context = { params: Promise<{ id: string }> };

export const GET = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  const { id } = await params;
  return Response.json({ specialDay: await getSpecialDay(deps.db, user.id, id, deps.clock.now()) });
});

export const PATCH = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  const input = await readJson(request, updateSpecialDaySchema);
  const { id } = await params;
  const specialDay = await updateSpecialDay(deps.db, user.id, id, input, deps.clock.now());
  return Response.json({ specialDay });
});

export const DELETE = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  const { id } = await params;
  await deleteSpecialDay(deps.db, user.id, id, deps.clock.now());
  return Response.json({});
});
