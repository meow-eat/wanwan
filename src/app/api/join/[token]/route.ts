import { authDeps } from "@/features/auth/server/deps";
import { requireSession } from "@/features/auth/server/request";
import { joinGroup, previewInvite } from "@/features/invites/server/service";
import { clientIp, route } from "@/lib/http";

type Context = { params: Promise<{ token: string }> };

/** Public: a visitor sees the group name, inviter and member count, nothing else. */
export const GET = route(async (request, { params }: Context) => {
  const preview = await previewInvite(authDeps(), (await params).token, clientIp(request));
  const { groupName, inviterNickname, memberCount } = preview;
  return Response.json({ invite: { groupName, inviterNickname, memberCount } });
});

export const POST = route(async (request, { params }: Context) => {
  const { deps, user } = await requireSession(request);
  const { groupId, joined } = await joinGroup(
    deps,
    user.id,
    (await params).token,
    clientIp(request),
  );
  return Response.json({ groupId, joined });
});
