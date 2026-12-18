import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { Screen } from "@/components/layout/Screen";
import { config } from "@/config";
import { copy } from "@/copy";
import { getCurrentUser } from "@/features/auth/server/current-user";
import { authDeps } from "@/features/auth/server/deps";
import { DuoJoinPreview } from "@/features/invites/components/DuoJoinPreview";
import { JoinMessage } from "@/features/invites/components/JoinMessage";
import { JoinPreview } from "@/features/invites/components/JoinPreview";
import { previewInvite } from "@/features/invites/server/service";
import { AppError } from "@/lib/errors";
import { clientIp } from "@/lib/http";
import { routes } from "@/routes";

export const metadata = { title: copy.join.expiredTitle };

type Props = { params: Promise<{ token: string }> };

async function loadPreview(token: string, userId?: string) {
  try {
    const ip = clientIp({ headers: await headers() });
    return { preview: await previewInvite(authDeps(), token, ip, userId) };
  } catch (error) {
    if (error instanceof AppError) return { error };
    throw error;
  }
}

/** Unknown, expired and revoked links all end in the same message (it must not reveal groups). */
function Unavailable({ error }: { error: AppError }) {
  const body =
    error.code === "RATE_LIMITED"
      ? copy.errors.rateLimited(error.details.retryAfterMinutes ?? 1)
      : copy.join.expiredBody(config.invite.defaultExpiryDays);
  return <JoinMessage mascot="search" title={copy.join.expiredTitle} body={body} />;
}

type Preview = NonNullable<Awaited<ReturnType<typeof loadPreview>>["preview"]>;

/** A link to your own unused duo is not a way in: say so instead of opening the group. */
const isOwnPersonLink = (preview: Preview) =>
  preview.kind === "duo" && Boolean(preview.memberGroupId) && preview.memberCount < 2;

function Invite({
  preview,
  token,
  signedIn,
}: {
  preview: Preview;
  token: string;
  signedIn: boolean;
}) {
  if (isOwnPersonLink(preview)) {
    return (
      <JoinMessage
        mascot="oops"
        title={copy.myPerson.ownLinkTitle}
        body={copy.myPerson.ownLinkBody}
      />
    );
  }
  if (preview.kind === "duo") {
    return (
      <DuoJoinPreview token={token} inviterNickname={preview.inviterNickname} signedIn={signedIn} />
    );
  }
  if (preview.isFull) {
    return (
      <JoinMessage
        mascot="squeezed"
        title={copy.join.fullTitle}
        body={copy.join.fullBody(preview.groupName, config.group.maxMembers)}
      />
    );
  }
  return <JoinPreview token={token} signedIn={signedIn} {...preview} />;
}

export default async function JoinPage({ params }: Props) {
  const { token } = await params;
  const user = await getCurrentUser();
  const { preview, error } = await loadPreview(token, user?.id);
  if (preview?.memberGroupId && !isOwnPersonLink(preview)) {
    redirect(routes.group(preview.memberGroupId));
  }
  return (
    <Screen>
      {preview ? (
        <Invite preview={preview} token={token} signedIn={Boolean(user)} />
      ) : (
        <Unavailable error={error} />
      )}
    </Screen>
  );
}
