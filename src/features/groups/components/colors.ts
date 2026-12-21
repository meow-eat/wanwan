import type { GroupColor } from "@/domain/enums";

/** Written out in full so Tailwind can find the class names. */
export const groupColorClass: Record<GroupColor, string> = {
  "group-duo": "bg-group-duo",
  "group-purple": "bg-group-purple",
  "group-blue": "bg-group-blue",
  "group-green": "bg-group-green",
  "group-yellow": "bg-group-yellow",
};

/** A group's chip on a screen about events: its colour as a soft fill, with the matching text. */
export const groupChipClass: Record<GroupColor, string> = {
  "group-duo": "bg-surface-pink text-accent-strong",
  "group-purple": "bg-cat-movie-bg text-cat-movie-fg",
  "group-blue": "bg-cat-sky-bg text-cat-sky-fg",
  "group-green": "bg-cat-travel-bg text-cat-travel-fg",
  "group-yellow": "bg-warning-soft text-warning-text",
};
