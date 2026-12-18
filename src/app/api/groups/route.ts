import { requireSession } from "@/features/auth/server/request";
import { startDuo } from "@/features/duo/server/service";
import { postGroupSchema } from "@/features/groups/schema";
import { createGroup, listGroups } from "@/features/groups/server/service";
import { readJson, route } from "@/lib/http";

export const GET = route(async (request) => {
  const { deps, user } = await requireSession(request);
  const cursor = new URL(request.url).searchParams.get("cursor") ?? undefined;
  return Response.json(await listGroups(deps.db, user.id, deps.clock.now(), cursor));
});

export const POST = route(async (request) => {
  const { deps, user } = await requireSession(request);
  const input = await readJson(request, postGroupSchema);
  if ("kind" in input) {
    return Response.json(
      { group: await startDuo(deps.db, user.id, deps.clock.now()) },
      { status: 201 },
    );
  }
  return Response.json(
    { group: await createGroup(deps.db, user.id, input, deps.clock.now()) },
    { status: 201 },
  );
});
