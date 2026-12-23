/** Declared once; shared by the database, Zod and the UI. */
export const groupKinds = ["duo", "friends"] as const;
export type GroupKind = (typeof groupKinds)[number];
export const groupStatuses = ["active", "archived"] as const;
/** Colour token names from design/tokens.json; the first is the default. */
export const groupColors = [
  "group-duo",
  "group-purple",
  "group-blue",
  "group-green",
  "group-yellow",
] as const;
export type GroupColor = (typeof groupColors)[number];
/**
 * Colour names for a category. Each has a `cat-<name>-bg` and `cat-<name>-fg` token, so the screen
 * never holds a hex value. The first five match the default categories.
 */
export const categoryColors = ["eat", "travel", "movie", "activity", "surprise", "sky"] as const;
export type CategoryColor = (typeof categoryColors)[number];
export const memberRoles = ["owner", "member"] as const;
export type MemberRole = (typeof memberRoles)[number];
export const eventStatuses = ["scheduled", "polling"] as const;
export type EventStatus = (typeof eventStatuses)[number];
export const rsvpStatuses = ["going", "maybe", "not_going"] as const;
export type RsvpStatus = (typeof rsvpStatuses)[number];
export const fxSources = ["auto", "manual"] as const;
export const splitModes = ["equal", "custom"] as const;
export const paymentMethods = ["promptpay", "cash"] as const;
export const settlementStatuses = ["pending", "transferred", "confirmed"] as const;
export const promptpayTypes = ["mobile", "ewallet"] as const;
export const wishLists = ["together", "personal"] as const;
export const wishVisibilities = ["private", "shared"] as const;
export const wishStatuses = ["open", "done"] as const;
export const specialDayKinds = ["anniversary", "birthday", "other"] as const;
export type SpecialDayKind = (typeof specialDayKinds)[number];
export const specialDayRepeats = ["yearly", "monthly", "once"] as const;
export type SpecialDayRepeat = (typeof specialDayRepeats)[number];
export const activityEntities = ["item", "event", "memory"] as const;
export const activityActions = [
  "create",
  "update",
  "delete",
  "restore",
  "move_in",
  "done",
  "undone",
  "photo_add",
  "photo_remove",
] as const;
export const repeatFrequencies = ["daily", "weekly", "monthly", "yearly"] as const;
export type RepeatFrequency = (typeof repeatFrequencies)[number];
export const planStatuses = ["active", "archived"] as const;
export type PlanStatus = (typeof planStatuses)[number];
export const planTaskModes = ["daily", "weekdays", "dates"] as const;
export type PlanTaskMode = (typeof planTaskModes)[number];
export const planModes = ["same", "day_by_day"] as const;
export type PlanMode = (typeof planModes)[number];
/** What a plan made a to-do from: one of its tasks, or the text written for one day. */
export const planSources = ["task", "day"] as const;
export type PlanSource = (typeof planSources)[number];
