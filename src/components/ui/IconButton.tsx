import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

const baseClass = "rounded-icon size-touch flex flex-none items-center justify-center";

const variants = {
  outline: "border-border bg-surface border",
  primary: "bg-primary text-on-primary aria-disabled:opacity-60",
  /** A bare mark inside a row that already has its own border. */
  plain: "text-text-faint",
};

const iconClass = `${baseClass} ${variants.outline}`;

export function IconButton({
  label,
  variant = "outline",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; variant?: keyof typeof variants }) {
  const className = `${baseClass} ${variants[variant]}`;
  return <button type="button" aria-label={label} className={className} {...props} />;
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
