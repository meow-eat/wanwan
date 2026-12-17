import { iconSize } from "@/components/ui/icon-size";
import { ChevronLeft } from "lucide-react";
import { IconLink } from "@/components/ui/IconButton";
import { copy } from "@/copy";

export function PageHeader({ title, back }: { title?: string; back: string }) {
  return (
    <header className="px-page flex items-center justify-between gap-2.5 pt-4 pb-4">
      <IconLink href={back} label={copy.common.back}>
        <ChevronLeft size={iconSize.lg} aria-hidden />
      </IconLink>
      {title && <h1 className="text-heading flex-1 text-center">{title}</h1>}
      <span className="w-touch flex-none" />
    </header>
  );
}
