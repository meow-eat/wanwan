import { requireSession } from "@/features/auth/server/request";
import { createInviteSchema } from "@/features/invites/schema";
import { createInvite } from "@/features/invites/server/service";
import { readJson, route } from "@/lib/http";

export const POST = route(async (request, { params }: { params: Promise<{ id: string }> }) => {
  const { deps, user } = await requireSession(request);
  const input = await readJson(request, createInviteSchema);
  const invite = await createInvite(deps, user.id, (await params).id, input);
  return Response.json({ invite }, { status: 201 });
});
