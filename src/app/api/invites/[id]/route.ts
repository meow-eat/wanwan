import { requireSession } from "@/features/auth/server/request";
import { revokeInvite } from "@/features/invites/server/service";
import { route } from "@/lib/http";

export const DELETE = route(async (request, { params }: { params: Promise<{ id: string }> }) => {
  const { deps, user } = await requireSession(request);
  await revokeInvite(deps, user.id, (await params).id);
  return Response.json({ ok: true });
});
