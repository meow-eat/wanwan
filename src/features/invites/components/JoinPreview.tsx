import Link from "next/link";

import { buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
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

/**
 * What a link shows before anyone joins: the group name, who invited, and how many are in.
 * Nothing about the members themselves, so no initials: a visitor has not joined yet.
 */
export function JoinPreview({ token, groupName, inviterNickname, memberCount, signedIn }: Props) {
  const here = routes.join(token);
  return (
    <div className="flex flex-1 flex-col">
      <div className="px-page flex flex-1 flex-col items-center justify-center text-center">
        <Mascot name="party" size="hero" />
        <h1 className="mt-2.5 break-words">
          <span className="font-body! text-text-muted text-body block font-normal!">
            {copy.join.invitedBy(inviterNickname)}
          </span>{" "}
          <span className="text-display mt-0.5 block">{groupName}</span>
        </h1>
        <p className="text-text-muted text-row mt-2.5 font-bold">
          {copy.join.members(memberCount)}
        </p>
        <Card className="text-text-muted text-small mt-4 px-3.5 py-3 text-left leading-normal">
          {copy.join.privacyBefore}
          <b className="text-text">{copy.join.privacyBusy}</b>
          {copy.join.privacyAfter}
        </Card>
      </div>
      <div className="px-page flex flex-col gap-2.5 pt-2.5 pb-8">
        {signedIn ? (
          <JoinButton token={token} />
        ) : (
          <Link href={withNext(routes.signup, here)} className={buttonClass()}>
            {copy.join.join}
          </Link>
        )}
        <Link href={signedIn ? routes.groups : routes.welcome} className={buttonClass("secondary")}>
          {copy.join.notNow}
        </Link>
        {!signedIn && (
          <Link
            href={withNext(routes.login, here)}
            className="text-text text-body min-h-touch flex items-center justify-center font-extrabold"
          >
            {copy.join.haveAccount}
          </Link>
        )}
      </div>
    </div>
  );
}
