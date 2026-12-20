import { config } from "@/config";
import type { CategoryColor } from "@/domain/enums";

export const categories = {
  title: "Categories",
  listLabel: "Your categories",
  items: (n: number) => `${n} ${n === 1 ? "item" : "items"}`,
  empty: "No categories yet. Add one below.",
  emptyReadOnly: "No categories.",
  newTitle: "New category",
  name: "Name",
  namePlaceholder: "Concerts",
  color: "Colour",
  colors: {
    eat: "Orange",
    travel: "Green",
    movie: "Purple",
    activity: "Pink",
    surprise: "Yellow",
  } satisfies Record<CategoryColor, string>,
  add: "Add category",
  edit: "Edit category",
  editNamed: (name: string) => `Edit ${name}`,
  delete: "Delete category",
  deleteTitle: (name: string) => `Delete ${name}?`,
  deleteBody: "Events in it stay, with no category.",
  keep: "Keep it",
  moveUp: (name: string) => `Move ${name} up`,
  moveDown: (name: string) => `Move ${name} down`,
  groupOwnerOnly: "Only the group owner can change these. You can still see them.",
  groupArchived: "This group was deleted, so its categories are read-only.",
  limit: `Up to ${config.category.maxPerOwner} categories.`,
};
