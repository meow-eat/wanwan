import { ChevronRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { iconSize } from "@/components/ui/icon-size";
import { copy } from "@/copy";
import { cn } from "@/lib/cn";

import { Chip } from "./Chip";

type Props = {
  icon: LucideIcon;
  title: string;
  description?: string;
  value?: string;

  href?: string;

  onClick?: () => void;

  control?: ReactNode;
  soon?: boolean;

  danger?: boolean;

  chevron?: boolean;
};

function RowBody({
  icon: Icon,
  title,
  description,
  value,
  control,
  soon,
  danger,
  href,
  chevron,
}: Props) {
  return (
    <>
      <span
        className={cn(
          "rounded-chip flex size-8 flex-none items-center justify-center",
          danger ? "bg-danger-soft text-danger" : "bg-surface-soft text-accent",
        )}
      >
        <Icon size={iconSize.row} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span
          className={cn(
            "text-row block font-bold",
            soon && "text-text-muted",
            danger && "text-danger",
          )}
        >
          {title}
        </span>
        {description && (
          <span className="text-text-muted text-meta block break-words">{description}</span>
        )}
      </span>
      {value && <span className="text-text-muted text-small">{value}</span>}
      {soon && <Chip>{copy.common.comingSoon}</Chip>}
      {control}
      {(href || chevron) && (
        <ChevronRight size={iconSize.sm} aria-hidden className="text-text-faint flex-none" />
      )}
    </>
  );
}

const rowClass =
  "flex min-h-row-min w-full items-center gap-3 border-divider px-3.5 py-2.5 text-left not-first:border-t";

export function ListRow(props: Props) {
  const { href, onClick, soon } = props;
  const body = <RowBody {...props} />;

  if (href) {
    return (
      <Link href={href} className={rowClass}>
        {body}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={rowClass}>
        {body}
      </button>
    );
  }
  return (
    <div className={rowClass} aria-disabled={soon || undefined}>
      {body}
    </div>
  );
}
