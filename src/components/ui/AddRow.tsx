import { Plus } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/cn";

import { iconSize } from "./icon-size";

type Props = {
  children: string;
  /**
   * `block` is the centred row at the end of a settings list. `inline` is the lighter row under
   * a list on Today: thinner line, label at the start, a red plus. `slim` is centred like
   * `block` with the thinner line, for a list inside a form.
   */
  variant?: "block" | "inline" | "slim";
} & ({ href: string; onClick?: never } | { onClick: () => void; href?: never });

const looks = {
  block: "rounded-field border-2 text-text-muted text-body justify-center gap-2 font-extrabold",
  slim: "rounded-field border-[1.5px] text-text-muted text-body justify-center gap-2 font-extrabold",
  inline: "rounded-slot border-[1.5px] text-text-muted text-body gap-2 px-3.5 font-bold",
} as const;

/** The dashed "+ Add ..." row at the end of a list: a link to a page, or a button that opens a sheet. */
export function AddRow({ children, variant = "block", href, onClick }: Props) {
  const className = cn(
    "border-border-dashed min-h-touch flex w-full items-center border-dashed",
    "hover:bg-surface-soft hover:text-accent transition duration-150 active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100",
    looks[variant],
  );
  const content = (
    <>
      <Plus
        size={variant === "inline" ? iconSize.sm : iconSize.xs}
        strokeWidth={variant === "inline" ? 2.6 : undefined}
        aria-hidden
        className={variant === "inline" ? "text-accent" : undefined}
      />
      {children}
    </>
  );
  if (href !== undefined) {
    return (
      <Link href={href} className={className}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} className={className}>
      {content}
    </button>
  );
}
