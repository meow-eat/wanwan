import { Cake, Heart, type LucideIcon, Star } from "lucide-react";

import type { SpecialDayKind } from "@/domain/enums";

/** Written out in full so Tailwind can find the class names. The colours are the design's. */
export const kindStyle: Record<SpecialDayKind, { icon: LucideIcon; tile: string }> = {
  anniversary: { icon: Heart, tile: "bg-surface text-accent-strong" },
  birthday: { icon: Cake, tile: "bg-cat-movie-bg text-cat-movie-fg" },
  other: { icon: Star, tile: "bg-cat-activity-bg text-cat-activity-fg" },
};
