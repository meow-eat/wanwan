import { Clapperboard, Cloud, Gift, type LucideIcon, Luggage, Smile, Soup } from "lucide-react";

import type { CategoryColor } from "@/domain/enums";

/**
 * Written out in full so Tailwind can find the class names. `bar` is the strong colour beside an
 * event on Today: the design draws it for Eat, Travel and Activity; the others borrow the matching
 * group colour (purple, blue, yellow) so each category has one.
 */
export const categoryStyle: Record<
  CategoryColor,
  { swatch: string; chip: string; bar: string; icon: LucideIcon }
> = {
  eat: {
    swatch: "bg-cat-eat-bg",
    chip: "bg-cat-eat-bg text-cat-eat-fg",
    bar: "bg-cat-eat-bar",
    icon: Soup,
  },
  travel: {
    swatch: "bg-cat-travel-bg",
    chip: "bg-cat-travel-bg text-cat-travel-fg",
    bar: "bg-cat-travel-bar",
    icon: Luggage,
  },
  movie: {
    swatch: "bg-cat-movie-bg",
    chip: "bg-cat-movie-bg text-cat-movie-fg",
    bar: "bg-group-purple",
    icon: Clapperboard,
  },
  activity: {
    swatch: "bg-cat-activity-bg",
    chip: "bg-cat-activity-bg text-cat-activity-fg",
    bar: "bg-cat-activity-bar",
    icon: Smile,
  },
  sky: {
    swatch: "bg-cat-sky-bg",
    chip: "bg-cat-sky-bg text-cat-sky-fg",
    bar: "bg-group-blue",
    icon: Cloud,
  },
  surprise: {
    swatch: "bg-warning-soft",
    chip: "bg-warning-soft text-warning-text",
    bar: "bg-warning",
    icon: Gift,
  },
};
