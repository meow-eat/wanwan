import { Clapperboard, Cloud, Gift, type LucideIcon, Luggage, Smile, Soup } from "lucide-react";

import type { CategoryColor } from "@/domain/enums";

/** Written out in full so Tailwind can find the class names. */
export const categoryStyle: Record<
  CategoryColor,
  { swatch: string; chip: string; icon: LucideIcon }
> = {
  eat: { swatch: "bg-cat-eat-bg", chip: "bg-cat-eat-bg text-cat-eat-fg", icon: Soup },
  travel: {
    swatch: "bg-cat-travel-bg",
    chip: "bg-cat-travel-bg text-cat-travel-fg",
    icon: Luggage,
  },
  movie: {
    swatch: "bg-cat-movie-bg",
    chip: "bg-cat-movie-bg text-cat-movie-fg",
    icon: Clapperboard,
  },
  activity: {
    swatch: "bg-cat-activity-bg",
    chip: "bg-cat-activity-bg text-cat-activity-fg",
    icon: Smile,
  },
  sky: { swatch: "bg-cat-sky-bg", chip: "bg-cat-sky-bg text-cat-sky-fg", icon: Cloud },
  surprise: { swatch: "bg-warning-soft", chip: "bg-warning-soft text-warning-text", icon: Gift },
};
