"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { copy } from "@/copy";
import { cn } from "@/lib/cn";
import { routes } from "@/routes";

export function GroupTabs({ groupId }: { groupId: string }) {
  const pathname = usePathname();
  const tabs = [
    { href: routes.group(groupId), label: copy.groups.events },
    { href: routes.groupMembers(groupId), label: copy.groups.membersTab },
    { href: routes.groupMoney(groupId), label: copy.groups.money },
    { href: routes.groupMemories(groupId), label: copy.groups.memories },
  ];
  return (
    <nav
      aria-label={copy.groups.tabsLabel}
      className="rounded-field bg-surface-tint mx-page flex gap-1 p-1"
    >
      {tabs.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className={cn(
            "rounded-chip min-h-touch text-body flex flex-1 items-center justify-center font-extrabold",
            pathname === href ? "bg-surface text-accent" : "text-text",
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
