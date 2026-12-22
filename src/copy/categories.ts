import { config } from "@/config";
import type { CategoryColor } from "@/domain/enums";

export const categories = {
  title: "Categories",
  listLabel: "Your categories",
  hintMine: "Shared by your wishes and events. Tap one to edit, drag to reorder.",
  hintGroup: "Used by this group's events. Tap one to edit, drag to reorder.",
  wishes: (n: number) => `${n} ${n === 1 ? "wish" : "wishes"}`,
  events: (n: number) => `${n} ${n === 1 ? "event" : "events"}`,
  notUsed: "Not used yet",
  empty: "No categories yet. Add one below.",
  emptyReadOnly: "No categories.",
  newTitle: "New category",
  editTitle: "Edit category",
  name: "Name",
  namePlaceholder: "Concerts",
  color: "Colour",
  usedBy: "Used by",
  colors: {
    eat: "Peach",
    travel: "Mint",
    movie: "Lavender",
    activity: "Pink",
    surprise: "Butter",
    sky: "Sky",
  } satisfies Record<CategoryColor, string>,
  add: "Add category",
  saveChanges: "Save changes",
  groupsTitle: "Group categories",
  canChange: "You can change",
  viewOnly: "View only",
  mine: "Mine",
  delete: "Delete category",
  deleteTitle: (name: string) => `Delete "${name}"?`,
  deleteHint: (used: string) =>
    used
      ? `Its ${used} stay, but lose their category. Nothing else is deleted.`
      : "Nothing uses it, so nothing else changes.",
  deleteBody: (used: string) =>
    used
      ? `Its ${used} stay, but lose their category. You can add the category again later.`
      : "You can add the category again later.",
  keep: "Keep category",
  reorder: (name: string) => `Reorder ${name}`,
  groupOwnerOnly: "Only the group owner can change these. You can still see them.",
  groupArchived: "This group was deleted, so its categories are read-only.",
  full: `You have ${config.category.maxPerOwner} categories, which is the most. Delete one to add another.`,
};
