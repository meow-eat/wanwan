import { requireSession } from "@/features/auth/server/request";
import { reorderCategoriesSchema } from "@/features/categories/schema";
import { reorderCategories } from "@/features/categories/server/service";
import { readJson, route } from "@/lib/http";

export const PUT = route(async (request) => {
  const { deps, user } = await requireSession(request);
  const input = await readJson(request, reorderCategoriesSchema);
  await reorderCategories(deps.db, user.id, input, deps.clock.now());
  return Response.json({});
});
