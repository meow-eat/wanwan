"use client";

import { CalendarDays, Heart, Image as ImageIcon, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { iconSize } from "@/components/ui/icon-size";
import { copy } from "@/copy";
import { cn } from "@/lib/cn";
import { routes } from "@/routes";

const tabs = [
  { href: routes.home, label: copy.nav.home, icon: CalendarDays },
  { href: routes.groups, label: copy.nav.groups, icon: Users },
  { href: routes.wishlist, label: copy.nav.wishlist, icon: Heart },
  { href: routes.memories, label: copy.nav.memories, icon: ImageIcon },
];

export function BottomNav() {
  const pathname = usePathname();
  // Settings is reached from Home, so Home stays highlighted there.
  const active = tabs.find((t) => t.href !== routes.home && pathname.startsWith(t.href))?.href;
  return (
    <nav
      aria-label={copy.nav.label}
      className="max-w-app border-border bg-surface rounded-t-nav h-nav fixed inset-x-0 bottom-0 mx-auto box-content flex border-t pb-[env(safe-area-inset-bottom)]"
    >
      {tabs.map(({ href, label, icon: Icon }) => {
        const current = href === (active ?? routes.home);
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? "page" : undefined}
            className={cn(
              "text-meta flex flex-1 flex-col items-center gap-1 pt-3",
              current ? "text-accent font-extrabold" : "text-text-muted font-bold",
            )}
          >
            <Icon size={iconSize.nav} aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
