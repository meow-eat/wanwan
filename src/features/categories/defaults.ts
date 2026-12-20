import type { CategoryColor } from "@/domain/enums";

/** What every person and every group starts with (SPEC: Categories). */
export const defaultCategories: readonly { name: string; color: CategoryColor }[] = [
  { name: "Eat", color: "eat" },
  { name: "Travel", color: "travel" },
  { name: "Movie", color: "movie" },
  { name: "Activity", color: "activity" },
  { name: "Surprise", color: "surprise" },
];
