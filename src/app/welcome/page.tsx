import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { Screen } from "@/components/layout/Screen";
import { buttonClass } from "@/components/ui/Button";
import { iconSize } from "@/components/ui/icon-size";
import { Mascot, type MascotName } from "@/components/ui/Mascot";
import { copy } from "@/copy";
import { requireUser } from "@/features/auth/server/current-user";
import { routes } from "@/routes";

export const metadata = { title: copy.welcome.title };

const choices: { href: string; mascot: MascotName; title: string; body: string }[] = [
  { href: routes.home, mascot: "onboardSolo", ...copy.welcome.solo },
  { href: routes.newGroup, mascot: "onboardFriends", ...copy.welcome.friends },
  { href: routes.addPerson, mascot: "onboardPerson", ...copy.welcome.person },
];

export default async function WelcomePage() {
  await requireUser();
  return (
    <Screen className="px-page pt-10 pb-8">
      <div className="flex flex-col items-center text-center">
        <Mascot name="calendar" size="welcome" />
        <h1 className="text-title mt-2">{copy.welcome.title}</h1>
        <p className="text-text-muted text-body mt-1.5">{copy.welcome.body}</p>
      </div>
      <ul className="mt-4 flex flex-col gap-2.5">
        {choices.map((choice) => (
          <li key={choice.href}>
            <Link
              href={choice.href}
              className="rounded-card border-border bg-surface flex items-center gap-3 border p-3.5"
            >
              <Mascot name={choice.mascot} size="card" />
              <span className="flex-1">
                <b className="text-card block font-extrabold">{choice.title}</b>
                <span className="text-text-muted text-small block">{choice.body}</span>
              </span>
              <ChevronRight size={iconSize.sm} aria-hidden className="text-text-faint" />
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-auto pt-6">
        <Link href={routes.home} className={buttonClass("secondary")}>
          {copy.welcome.skip}
        </Link>
      </div>
    </Screen>
  );
}
