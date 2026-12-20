import { requireSession } from "@/features/auth/server/request";
import { createCategorySchema, listCategoriesSchema } from "@/features/categories/schema";
import { createCategory, listCategories } from "@/features/categories/server/service";
import { AppError } from "@/lib/errors";
import { readJson, route } from "@/lib/http";

export const GET = route(async (request) => {
  const { deps, user } = await requireSession(request);
  const parsed = listCategoriesSchema.safeParse({
    groupId: new URL(request.url).searchParams.get("groupId") ?? undefined,
  });
  if (!parsed.success) throw new AppError("NOT_FOUND");
  return Response.json(
    await listCategories(deps.db, user.id, parsed.data.groupId, deps.clock.now()),
  );
});

export const POST = route(async (request) => {
  const { deps, user } = await requireSession(request);
  const input = await readJson(request, createCategorySchema);
  const category = await createCategory(deps.db, user.id, input, deps.clock.now());
  return Response.json({ category }, { status: 201 });
});
