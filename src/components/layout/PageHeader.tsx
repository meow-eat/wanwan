import { ChevronLeft, X } from "lucide-react";
import type { ReactNode } from "react";

import { iconSize } from "@/components/ui/icon-size";
import { IconLink } from "@/components/ui/IconButton";
import { copy } from "@/copy";

type Props = {
  title?: string;
  back: string;
  action?: ReactNode;
  /** For a page that is a task to finish or leave (edit forms) the design shows an X. */
  close?: boolean;
};

export function PageHeader({ title, back, action, close }: Props) {
  return (
    <header className="px-page flex items-center justify-between gap-2.5 pt-4 pb-4">
      <IconLink href={back} label={close ? copy.common.cancel : copy.common.back}>
        {close ? (
          <X size={iconSize.lg} aria-hidden />
        ) : (
          <ChevronLeft size={iconSize.lg} aria-hidden />
        )}
      </IconLink>
      {title && <h1 className="text-heading flex-1 text-center">{title}</h1>}
      {action ?? <span className="w-touch flex-none" />}
    </header>
  );
}
