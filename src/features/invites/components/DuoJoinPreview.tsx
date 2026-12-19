import Link from "next/link";

import { buttonClass } from "@/components/ui/Button";
import { Mascot } from "@/components/ui/Mascot";
import { copy } from "@/copy";
import { withNext } from "@/lib/return-path";
import { routes } from "@/routes";

import { JoinButton } from "./JoinButton";

type Props = { token: string; inviterNickname: string; signedIn: boolean };

/** What a personal link shows: who asks, and what the two of you would share. */
export function DuoJoinPreview({ token, inviterNickname, signedIn }: Props) {
  const here = routes.join(token);
  return (
    <div className="flex flex-1 flex-col">
      <div className="px-page flex flex-1 flex-col items-center justify-center text-center">
        <Mascot name="duo" size="hero" />
        <h1 className="text-title mt-2.5 break-words">
          {copy.myPerson.inviteTitle(inviterNickname)}
        </h1>
        <p className="text-text-muted text-body max-w-intro mt-3">{copy.myPerson.inviteBody}</p>
      </div>
      <div className="px-page flex flex-col gap-2.5 pt-2.5 pb-8">
        {signedIn ? (
          <JoinButton token={token} label={copy.myPerson.accept} />
        ) : (
          <Link href={withNext(routes.signup, here)} className={buttonClass()}>
            {copy.myPerson.accept}
          </Link>
        )}
        <Link href={signedIn ? routes.groups : routes.welcome} className={buttonClass("secondary")}>
          {copy.join.notNow}
        </Link>
      </div>
    </div>
  );
}
