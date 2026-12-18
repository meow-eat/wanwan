import { config } from "@/config";

/** Leave, delete and restore a group. Kept apart so `index.ts` stays under the size limit. */
export const lifecycle = {
  leave: "Leave group",
  leaveTitle: (name: string) => `Leave ${name}?`,
  leaveBody:
    "You will stop seeing its events. Your events there stay for the group. You can join again with a new invite.",
  leaveBodyOwner:
    "You are the owner. The member who has been here longest becomes the owner. If you are the last one, the group is deleted.",
  stay: "Stay in group",
  delete: "Delete group",
  deleteTitle: (name: string) => `Delete ${name}?`,
  deleteBody: (members: number, days: number) =>
    `All ${members} ${members === 1 ? "member loses" : "members lose"} access. You can restore it within ${days} days from Settings. After that it is gone for good.`,
  // The name is set in bold apart from the label, which is shown in capitals: the check is
  // case-sensitive, so the person must see the name exactly as they have to type it.
  deleteTypeLabel: "Confirm group name",
  deleteTypeBefore: "Type ",
  deleteTypeAfter: " to confirm.",
  settingsTitle: "Group settings",
  deleteHint: "Owner only. Everyone loses access.",
  keep: "Keep it",
  archivedTitle: "This group was deleted",
  // The date is set in bold between the two parts.
  archivedReadBefore: "You can read it until ",
  archivedReadAfter: (daysLeft: number) =>
    ` (${daysLeft} ${daysLeft === 1 ? "day" : "days"} left). Nothing can be added or changed.`,
  archivedOwnerOnly: "Only the owner can restore it.",
  archivedReadOnly: "Read-only: no replies, comments or new events",
  restore: "Restore group",
  restored: "Group restored",
  restoredSkipped: (n: number) =>
    `${n} ${n === 1 ? "member was" : "members were"} left out because they are in ${config.group.maxPerUser} groups already.`,
  deletedTitle: "Deleted groups",
  deletedHint: (days: number) =>
    `A deleted group stays here for ${days} days. The owner can restore it.`,
  deletedEmptyTitle: "Nothing deleted",
  deletedEmptyBody: "Groups you delete or leave as the last member show up here.",
  restorableUntil: (date: string) => `Restore until ${date}`,
  readableUntil: (date: string) => `Read-only until ${date}`,
} as const;
