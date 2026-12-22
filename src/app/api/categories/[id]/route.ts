import { requireSession } from "@/features/auth/server/request";
import { updateCategorySchema } from "@/features/categories/schema";
import { deleteCategory, updateCategory } from "@/features/categories/server/service";
import { readJson, route } from "@/lib/http";

type Context = { params: Promise<{ id: string }> };

export const PATCH = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  const input = await readJson(request, updateCategorySchema);
  const { id } = await params;
  const category = await updateCategory(deps.db, user.id, id, input, deps.clock.now());
  return Response.json({ category });
});

export const DELETE = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  const { id } = await params;
  await deleteCategory(deps.db, user.id, id, deps.clock.now());
  return Response.json({});
});
