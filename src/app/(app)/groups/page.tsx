import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { copy } from "@/copy";
import { routes } from "@/routes";

export const metadata = { title: copy.tabs.groups.title };

export default function GroupsPage() {
  return (
    <EmptyState mascot="friends" title={copy.tabs.groups.title} body={copy.tabs.groups.body}>
      <Link href={routes.newGroup} className={buttonClass()}>
        {copy.tabs.newGroup}
      </Link>
      <Link href={routes.addPerson} className={buttonClass("secondary")}>
        {copy.tabs.addPerson}
      </Link>
    </EmptyState>
  );
}
