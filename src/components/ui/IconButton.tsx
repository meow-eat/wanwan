import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

const iconClass =
  "rounded-icon border-border bg-surface size-touch flex flex-none items-center justify-center border";

export function IconButton({
  label,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button type="button" aria-label={label} className={iconClass} {...props} />;
}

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
    <Link href={href} aria-label={label} className={iconClass}>
      {children}
    </Link>
  );
}
