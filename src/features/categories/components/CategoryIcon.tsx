import { iconSize } from "@/components/ui/icon-size";
import type { CategoryColor } from "@/domain/enums";
import { cn } from "@/lib/cn";

import { categoryStyle } from "./category-style";

/** The coloured square a category is shown with, here and later on events. */
export function CategoryIcon({ color }: { color: CategoryColor }) {
  const { chip, icon: Icon } = categoryStyle[color];
  return (
    <span className={cn("rounded-chip flex size-9 flex-none items-center justify-center", chip)}>
      <Icon size={iconSize.row} aria-hidden />
    </span>
  );
}
