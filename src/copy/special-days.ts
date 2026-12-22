import { config } from "@/config";
import type { SpecialDayKind, SpecialDayRepeat } from "@/domain/enums";

export const specialDays = {
  title: "Special days",
  listHint: "Birthdays and dates that matter. Info only: no RSVP, never busy.",
  empty: "Nothing here yet",
  emptyBody: "Add a birthday or an anniversary and it shows on your calendar in gold.",
  add: "Add a special day",
  kinds: {
    birthday: "Birthday",
    anniversary: "Anniversary",
    other: "Other",
  } satisfies Record<SpecialDayKind, string>,
  newTitle: {
    birthday: "Add birthday",
    anniversary: "Add anniversary",
    other: "Add special day",
  } satisfies Record<SpecialDayKind, string>,
  editTitle: {
    birthday: "Edit birthday",
    anniversary: "Edit anniversary",
    other: "Edit special day",
  } satisfies Record<SpecialDayKind, string>,
  type: "Type",
  name: "Name",
  namePlaceholder: {
    birthday: "Nook",
    anniversary: "Our anniversary",
    other: "First date",
  } satisfies Record<SpecialDayKind, string>,
  date: "Date",
  dateLabel: "Date",
  repeat: "Repeat",
  repeats: {
    yearly: "Every year",
    monthly: "Every month",
    once: "Once",
  } satisfies Record<SpecialDayRepeat, string>,
  repeatHint: {
    yearly: "Repeats every year. Info only, no RSVP.",
    monthly: "Repeats every month. Info only, no RSVP.",
    once: "Happens once. Info only, no RSVP.",
  } satisfies Record<SpecialDayRepeat, string>,
  /** The small word after the date in a list row. */
  repeatWord: {
    yearly: "yearly",
    monthly: "monthly",
    once: "once",
  } satisfies Record<SpecialDayRepeat, string>,
  everyDay: (ordinal: string) => `Every ${ordinal}`,
  remindMe: "Remind me",
  remindHint: "The day before",
  save: "Save",
  saveChanges: "Save changes",
  delete: "Delete special day",
  deleteTitle: (name: string) => `Delete "${name}"?`,
  deleteBody: "It disappears from your calendar. You can add it again later.",
  deleteHint: "It is only removed from the calendar. Nothing else changes.",
  keep: "Keep it",
  sharedWith: "Shared with My person",
  full: `You have ${config.specialDay.maxPerOwner} special days, which is the most. Delete one to add another.`,
};
