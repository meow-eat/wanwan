import Link from "next/link";

import { buttonClass } from "@/components/ui/Button";
import { Mascot } from "@/components/ui/Mascot";
import { copy } from "@/copy";
import { withNext } from "@/lib/return-path";
import { routes } from "@/routes";

import { JoinButton } from "./JoinButton";

type Props = {
  token: string;
  groupName: string;
  inviterNickname: string;
  memberCount: number;
  signedIn: boolean;
};

/** What a link shows before anyone joins: the group name, who invited, and how many are in. */
export function JoinPreview({ token, groupName, inviterNickname, memberCount, signedIn }: Props) {
  const here = routes.join(token);
  return (
    <div className="px-page flex flex-1 flex-col items-center pt-10 pb-8 text-center">
      <Mascot name="party" size="hero" />
      <h1 className="text-title mt-4 break-words">
        {copy.join.invitedYou(inviterNickname, groupName)}
      </h1>
      <p className="text-text-muted text-row mt-1.5 font-bold">{copy.join.members(memberCount)}</p>
      <p className="text-text-muted text-body mt-3 max-w-intro">{copy.join.privacy}</p>
      <div className="mt-auto flex w-full flex-col gap-2.5 pt-6">
        {signedIn ? (
          <>
            <JoinButton token={token} />
            <Link href={routes.groups} className={buttonClass("secondary")}>
              {copy.join.notNow}
            </Link>
          </>
        ) : (
          <>
            <Link href={withNext(routes.signup, here)} className={buttonClass()}>
              {copy.join.join}
            </Link>
            <Link href={withNext(routes.login, here)} className={buttonClass("secondary")}>
              {copy.join.haveAccount}
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
