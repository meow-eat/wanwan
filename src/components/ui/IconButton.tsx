import Link from "next/link";
import type { ReactNode } from "react";

export function IconLink({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="rounded-icon border-border bg-surface size-touch flex flex-none items-center justify-center border"
    >
      {children}
    </Link>
  );
}
