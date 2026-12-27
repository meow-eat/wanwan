import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  bigint,
  boolean,
  check,
  customType,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  time,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import * as e from "../domain/enums";

export const groupKind = pgEnum("group_kind", e.groupKinds);
export const groupStatus = pgEnum("group_status", e.groupStatuses);
export const memberRole = pgEnum("member_role", e.memberRoles);
export const eventStatus = pgEnum("event_status", e.eventStatuses);
export const rsvpStatus = pgEnum("rsvp_status", e.rsvpStatuses);
export const fxSource = pgEnum("fx_source", e.fxSources);
export const splitMode = pgEnum("split_mode", e.splitModes);
export const paymentMethod = pgEnum("payment_method", e.paymentMethods);
export const settlementStatus = pgEnum("settlement_status", e.settlementStatuses);
export const promptpayType = pgEnum("promptpay_type", e.promptpayTypes);
export const wishList = pgEnum("wish_list", e.wishLists);
export const wishVisibility = pgEnum("wish_visibility", e.wishVisibilities);
export const wishStatus = pgEnum("wish_status", e.wishStatuses);
export const specialDayKind = pgEnum("special_day_kind", e.specialDayKinds);
export const specialDayRepeat = pgEnum("special_day_repeat", e.specialDayRepeats);
export const activityEntity = pgEnum("activity_entity", e.activityEntities);
export const activityAction = pgEnum("activity_action", e.activityActions);
export const planStatus = pgEnum("plan_status", e.planStatuses);
export const planTaskMode = pgEnum("plan_task_mode", e.planTaskModes);
export const planMode = pgEnum("plan_mode", e.planModes);
export const planSource = pgEnum("plan_source", e.planSources);

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

const id = () =>
  uuid("id")
    .primaryKey()
    .default(sql`uuidv7()`);
const at = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = () => at("created_at").notNull().defaultNow();
const updatedAt = () => at("updated_at").notNull().defaultNow();
const money = (name: string) => bigint(name, { mode: "number" });
const ref = (name: string, column: () => AnyPgColumn) => uuid(name).references(column);
const owned = (name: string, column: () => AnyPgColumn) =>
  uuid(name).notNull().references(column, { onDelete: "cascade" });

export const users = pgTable(
  "users",
  {
    id: id(),
    username: text("username").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    nickname: text("nickname").notNull(),
    email: text("email").unique(),
    emailVerifiedAt: at("email_verified_at"),
    recoveryCodeHash: text("recovery_code_hash").notNull(),
    avatarPath: text("avatar_path"),
    timezone: text("timezone").notNull(),
    timezoneAuto: boolean("timezone_auto").notNull().default(true),
    hideByDefault: boolean("hide_by_default").notNull().default(false),
    pushEnabled: boolean("push_enabled").notNull().default(false),
    promptpayType: promptpayType("promptpay_type"),
    promptpayValue: text("promptpay_value"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [check("users_username_format", sql`${t.username} ~ '^[a-z0-9_]{3,20}$'`)],
);

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: owned("user_id", () => users.id),
    expiresAt: at("expires_at").notNull(),
    lastUsedAt: at("last_used_at").notNull(),
    userAgent: text("user_agent"),
    createdAt: createdAt(),
  },
  (t) => [index("sessions_user_idx").on(t.userId), index("sessions_expires_idx").on(t.expiresAt)],
);

export const authIdentities = pgTable(
  "auth_identities",
  {
    id: id(),
    userId: owned("user_id", () => users.id),
    provider: text("provider").notNull(),
    providerUserId: text("provider_user_id").notNull(),
    email: text("email"),
    createdAt: createdAt(),
  },
  (t) => [
    unique().on(t.provider, t.providerUserId),
    index("auth_identities_user_idx").on(t.userId),
  ],
);

export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text("key").primaryKey(),
    count: integer("count").notNull(),
    windowStart: at("window_start").notNull(),
  },
  (t) => [index("rate_limits_window_idx").on(t.windowStart)],
);

export const groups = pgTable(
  "groups",
  {
    id: id(),
    kind: groupKind("kind").notNull(),
    name: text("name").notNull(),
    ownerId: ref("owner_id", () => users.id).notNull(),
    baseCurrency: text("base_currency").notNull().default("THB"),
    primarySpecialDayId: uuid("primary_special_day_id").references(
      (): AnyPgColumn => specialDays.id,
      {
        onDelete: "set null",
      },
    ),
    status: groupStatus("status").notNull().default("active"),
    archivedAt: at("archived_at"),
    purgeAfter: at("purge_after"),
    storageBytes: money("storage_bytes").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("groups_owner_idx").on(t.ownerId),
    index("groups_primary_day_idx").on(t.primarySpecialDayId),
    index("groups_purge_idx").on(t.status, t.purgeAfter),
  ],
);

export const groupMembers = pgTable(
  "group_members",
  {
    groupId: owned("group_id", () => groups.id),
    userId: ref("user_id", () => users.id).notNull(),
    role: memberRole("role").notNull().default("member"),
    color: text("color"),
    partnerNickname: text("partner_nickname"),
    joinedAt: at("joined_at").notNull().defaultNow(),
    leftAt: at("left_at"),

    leftWithGroup: boolean("left_with_group").notNull().default(false),
  },
  (t) => [
    primaryKey({ columns: [t.groupId, t.userId] }),
    index("group_members_user_idx").on(t.userId, t.leftAt),
    uniqueIndex("group_members_one_owner")
      .on(t.groupId)
      .where(sql`${t.role} = 'owner' and ${t.leftAt} is null`),
  ],
);

export const groupInvites = pgTable(
  "group_invites",
  {
    id: id(),
    tokenHash: text("token_hash").notNull().unique(),
    groupId: owned("group_id", () => groups.id),
    createdBy: ref("created_by", () => users.id).notNull(),
    expiresAt: at("expires_at"),
    maxUses: integer("max_uses"),
    usedCount: integer("used_count").notNull().default(0),
    revokedAt: at("revoked_at"),
    createdAt: createdAt(),
  },
  (t) => [
    index("group_invites_group_idx").on(t.groupId),
    index("group_invites_creator_idx").on(t.createdBy),
    index("group_invites_expires_idx").on(t.expiresAt),
  ],
);

export const categories = pgTable(
  "categories",
  {
    id: id(),
    groupId: uuid("group_id").references(() => groups.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    color: text("color").$type<e.CategoryColor>().notNull(),
    sort: integer("sort").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check(
      "categories_color",
      // Literals, not parameters: a CHECK in a migration cannot hold placeholders.
      sql`${t.color} in (${sql.raw(e.categoryColors.map((name) => `'${name}'`).join(", "))})`,
    ),
    check("categories_one_owner", sql`num_nonnulls(${t.groupId}, ${t.userId}) = 1`),
    index("categories_group_idx").on(t.groupId, t.sort),
    index("categories_user_idx").on(t.userId, t.sort),
  ],
);

/**
 * One row means "the default categories were created for this owner". It is what stops them coming
 * back after the owner deletes them all (decisions/013-categories.md).
 */
export const categorySeeds = pgTable(
  "category_seeds",
  {
    id: id(),
    groupId: uuid("group_id").references(() => groups.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [
    check("category_seeds_one_owner", sql`num_nonnulls(${t.groupId}, ${t.userId}) = 1`),
    unique("category_seeds_group_unique").on(t.groupId),
    unique("category_seeds_user_unique").on(t.userId),
  ],
);

export const events = pgTable(
  "events",
  {
    id: id(),
    ownerId: ref("owner_id", () => users.id).notNull(),
    /** Who made it. The owner can change when the creator leaves the group (decisions/020). */
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    groupId: uuid("group_id").references(() => groups.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    allDay: boolean("all_day").notNull().default(false),
    startDate: date("start_date"),
    endDate: date("end_date"),
    startsAt: at("starts_at"),
    endsAt: at("ends_at"),
    tz: text("tz"),
    place: text("place"),
    link: text("link"),
    note: text("note"),
    categoryId: uuid("category_id").references(() => categories.id, { onDelete: "set null" }),
    hidden: boolean("hidden").notNull().default(false),
    rrule: text("rrule"),
    rruleUntil: at("rrule_until"),
    reminderMinutes: integer("reminder_minutes")
      .array()
      .notNull()
      .default(sql`'{}'`),
    status: eventStatus("status").notNull().default("scheduled"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: at("deleted_at"),
  },
  (t) => [
    check(
      "events_time_shape",
      sql`case
        when ${t.status} = 'polling' then num_nonnulls(${t.startDate}, ${t.endDate}, ${t.startsAt}, ${t.endsAt}) = 0
        when ${t.allDay} then num_nonnulls(${t.startDate}, ${t.endDate}) = 2 and num_nonnulls(${t.startsAt}, ${t.endsAt}) = 0
        else num_nonnulls(${t.startsAt}, ${t.endsAt}, ${t.tz}) = 3 and num_nonnulls(${t.startDate}, ${t.endDate}) = 0
      end`,
    ),
    check(
      "events_ends_after_start",
      sql`(${t.endDate} is null or ${t.endDate} >= ${t.startDate}) and (${t.endsAt} is null or ${t.endsAt} >= ${t.startsAt})`,
    ),
    // A vote is for a friends group to answer, so it is never personal, hidden or repeating.
    check(
      "events_poll_shape",
      sql`${t.status} <> 'polling' or (${t.groupId} is not null and not ${t.hidden} and ${t.rrule} is null)`,
    ),
    index("events_owner_starts_idx").on(t.ownerId, t.startsAt),
    index("events_owner_date_idx").on(t.ownerId, t.startDate),
    index("events_group_starts_idx").on(t.groupId, t.startsAt),
    index("events_group_date_idx").on(t.groupId, t.startDate),
    index("events_creator_idx").on(t.createdBy),
    index("events_category_idx").on(t.categoryId),
    index("events_deleted_idx").on(t.deletedAt),
  ],
);

export const eventRsvps = pgTable(
  "event_rsvps",
  {
    eventId: owned("event_id", () => events.id),
    userId: ref("user_id", () => users.id).notNull(),
    status: rsvpStatus("status").notNull(),
    updatedAt: updatedAt(),
  },
  (t) => [
    primaryKey({ columns: [t.eventId, t.userId] }),
    index("event_rsvps_user_idx").on(t.userId),
  ],
);

export const eventPollOptions = pgTable(
  "event_poll_options",
  {
    id: id(),
    eventId: owned("event_id", () => events.id),
    allDay: boolean("all_day").notNull().default(false),
    startDate: date("start_date"),
    endDate: date("end_date"),
    startsAt: at("starts_at"),
    endsAt: at("ends_at"),
    tz: text("tz"),
    picked: boolean("picked").notNull().default(false),
  },
  (t) => [
    check(
      "poll_options_time_shape",
      sql`case
        when ${t.allDay} then num_nonnulls(${t.startDate}, ${t.endDate}) = 2 and num_nonnulls(${t.startsAt}, ${t.endsAt}, ${t.tz}) = 0
        else num_nonnulls(${t.startsAt}, ${t.endsAt}, ${t.tz}) = 3 and num_nonnulls(${t.startDate}, ${t.endDate}) = 0
      end`,
    ),
    check(
      "poll_options_ends_after_start",
      sql`(${t.endDate} is null or ${t.endDate} >= ${t.startDate}) and (${t.endsAt} is null or ${t.endsAt} >= ${t.startsAt})`,
    ),
    index("poll_options_event_idx").on(t.eventId, t.startsAt),
  ],
);

export const eventPollVotes = pgTable(
  "event_poll_votes",
  {
    optionId: owned("option_id", () => eventPollOptions.id),
    userId: ref("user_id", () => users.id).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.optionId, t.userId] }),
    index("poll_votes_user_idx").on(t.userId),
  ],
);

/** Who has saved a vote, also with no date ticked: without this they look like they never voted. */
export const eventPollVoters = pgTable(
  "event_poll_voters",
  {
    eventId: owned("event_id", () => events.id),
    userId: ref("user_id", () => users.id).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.eventId, t.userId] }),
    index("poll_voters_user_idx").on(t.userId),
  ],
);

export const eventComments = pgTable(
  "event_comments",
  {
    id: id(),
    eventId: owned("event_id", () => events.id),
    // The group it was written in: moving the event must not show it to another (decisions/021).
    groupId: owned("group_id", () => groups.id),
    userId: ref("user_id", () => users.id).notNull(),
    body: text("body").notNull(),
    createdAt: createdAt(),
    deletedAt: at("deleted_at"),
  },
  (t) => [
    index("event_comments_event_idx").on(t.eventId, t.groupId, t.id),
    index("event_comments_group_idx").on(t.groupId),
    index("event_comments_user_idx").on(t.userId),
    index("event_comments_deleted_idx").on(t.deletedAt),
  ],
);

export const plans = pgTable(
  "plans",
  {
    id: id(),
    userId: owned("user_id", () => users.id),
    title: text("title").notNull(),
    color: text("color"),
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    status: planStatus("status").notNull().default("active"),
    mode: planMode("mode").notNull().default("same"),
    /** ISO weekdays a day-by-day plan uses. */
    dayWeekdays: smallint("day_weekdays")
      .array()
      .notNull()
      .default(sql`'{1,2,3,4,5,6,7}'`),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check(
      "plans_range",
      sql`${t.endDate} >= ${t.startDate} and ${t.endDate} - ${t.startDate} < 366`,
    ),
    index("plans_user_idx").on(t.userId, t.status),
  ],
);

export const planTasks = pgTable(
  "plan_tasks",
  {
    id: id(),
    planId: owned("plan_id", () => plans.id),
    title: text("title").notNull(),
    detail: text("detail"),
    mode: planTaskMode("mode").notNull(),
    weekdays: smallint("weekdays").array(),
    dates: date("dates").array(),
    sort: integer("sort").notNull().default(0),
  },
  (t) => [index("plan_tasks_plan_idx").on(t.planId, t.sort)],
);

export const planDays = pgTable(
  "plan_days",
  {
    planId: owned("plan_id", () => plans.id),
    date: date("date").notNull(),
    detail: text("detail").notNull(),
  },
  (t) => [primaryKey({ columns: [t.planId, t.date] })],
);

/** A plan to-do the person deleted: its task (or day text) is not made again on that day. */
export const planSkips = pgTable(
  "plan_skips",
  {
    id: id(),
    planId: owned("plan_id", () => plans.id),
    source: planSource("source").notNull(),
    planTaskId: uuid("plan_task_id").references(() => planTasks.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
  },
  (t) => [
    unique("plan_skips_slot").on(t.planId, t.source, t.planTaskId, t.date).nullsNotDistinct(),
    index("plan_skips_task_idx").on(t.planTaskId),
  ],
);

export const todos = pgTable(
  "todos",
  {
    id: id(),
    userId: owned("user_id", () => users.id),
    date: date("date").notNull(),
    title: text("title").notNull(),
    doneAt: at("done_at"),
    sort: integer("sort").notNull().default(0),
    carriedDays: integer("carried_days").notNull().default(0),
    planId: uuid("plan_id").references(() => plans.id, { onDelete: "set null" }),
    planTaskId: uuid("plan_task_id").references(() => planTasks.id, { onDelete: "set null" }),
    detached: boolean("detached").notNull().default(false),
    /** Shown under the title; copied from the plan task when the plan is applied. */
    detail: text("detail"),
    /** The plan slot this was made for. It stays when the to-do moves to another day. */
    planDate: date("plan_date"),
    planSource: planSource("plan_source"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("todos_user_date_idx").on(t.userId, t.date, t.sort),
    index("todos_plan_idx").on(t.planId, t.date),
    index("todos_plan_task_idx").on(t.planTaskId),
  ],
);

export const wishes = pgTable(
  "wishes",
  {
    id: id(),
    groupId: ref("group_id", () => groups.id),
    ownerId: ref("owner_id", () => users.id).notNull(),
    list: wishList("list"),
    visibility: wishVisibility("visibility"),
    title: text("title").notNull(),
    categoryId: uuid("category_id").references(() => categories.id, { onDelete: "set null" }),
    startDate: date("start_date"),
    startTime: time("start_time"),
    endDate: date("end_date"),
    endTime: time("end_time"),
    allDay: boolean("all_day").notNull().default(false),
    place: text("place"),
    link: text("link"),
    note: text("note"),
    status: wishStatus("status").notNull().default("open"),
    doneOn: date("done_on"),
    doneNote: text("done_note"),
    copiedFromId: uuid("copied_from_id").references((): AnyPgColumn => wishes.id, {
      onDelete: "set null",
    }),
    createdBy: ref("created_by", () => users.id).notNull(),
    updatedBy: ref("updated_by", () => users.id).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: at("deleted_at"),
    deletedBy: ref("deleted_by", () => users.id),
  },
  (t) => [
    check(
      "wishes_list_shape",
      sql`case
        when ${t.groupId} is null then ${t.list} is null and ${t.visibility} is null
        when ${t.list} = 'together' then ${t.visibility} is null
        else ${t.list} is not null and ${t.visibility} is not null
      end`,
    ),
    index("wishes_owner_idx").on(t.ownerId, t.status, t.createdAt),
    index("wishes_group_idx").on(t.groupId, t.list, t.status),
    index("wishes_category_idx").on(t.categoryId),
    index("wishes_copied_from_idx").on(t.copiedFromId),
    index("wishes_created_by_idx").on(t.createdBy),
    index("wishes_updated_by_idx").on(t.updatedBy),
    index("wishes_deleted_by_idx").on(t.deletedBy),
    index("wishes_deleted_idx").on(t.deletedAt),
  ],
);

export const photos = pgTable(
  "photos",
  {
    id: id(),
    eventId: uuid("event_id").references(() => events.id, { onDelete: "cascade" }),
    itemId: uuid("item_id").references(() => wishes.id, { onDelete: "cascade" }),
    uploadedBy: ref("uploaded_by", () => users.id).notNull(),
    path: text("path").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    bytes: integer("bytes").notNull(),
    sort: integer("sort").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [
    check("photos_one_parent", sql`num_nonnulls(${t.eventId}, ${t.itemId}) = 1`),
    index("photos_event_idx").on(t.eventId, t.uploadedBy),
    index("photos_item_idx").on(t.itemId, t.sort),
    index("photos_uploader_idx").on(t.uploadedBy),
  ],
);

export const expenses = pgTable(
  "expenses",
  {
    id: id(),
    eventId: owned("event_id", () => events.id),
    groupId: owned("group_id", () => groups.id),
    paidBy: ref("paid_by", () => users.id).notNull(),
    title: text("title").notNull(),
    amountMinor: money("amount_minor").notNull(),
    currency: text("currency").notNull(),
    fxRateToBase: numeric("fx_rate_to_base", { precision: 20, scale: 10 }).notNull(),
    fxSource: fxSource("fx_source").notNull(),
    baseAmountMinor: money("base_amount_minor").notNull(),
    splitMode: splitMode("split_mode").notNull(),
    receiptPhotoId: uuid("receipt_photo_id").references(() => photos.id, { onDelete: "set null" }),
    createdBy: ref("created_by", () => users.id).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: at("deleted_at"),
  },
  (t) => [
    check("expenses_positive", sql`${t.amountMinor} > 0 and ${t.fxRateToBase} > 0`),
    index("expenses_event_idx").on(t.eventId, t.createdAt),
    index("expenses_group_idx").on(t.groupId, t.createdAt),
    index("expenses_paid_by_idx").on(t.paidBy),
    index("expenses_receipt_idx").on(t.receiptPhotoId),
    index("expenses_created_by_idx").on(t.createdBy),
    index("expenses_deleted_idx").on(t.deletedAt),
  ],
);

export const expenseShares = pgTable(
  "expense_shares",
  {
    expenseId: owned("expense_id", () => expenses.id),
    userId: ref("user_id", () => users.id).notNull(),
    shareMinor: money("share_minor").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.expenseId, t.userId] }),
    index("expense_shares_user_idx").on(t.userId),
  ],
);

export const settlements = pgTable(
  "settlements",
  {
    id: id(),
    groupId: owned("group_id", () => groups.id),
    fromUser: ref("from_user", () => users.id).notNull(),
    toUser: ref("to_user", () => users.id).notNull(),
    amountMinor: money("amount_minor").notNull(),
    method: paymentMethod("method").notNull(),
    status: settlementStatus("status").notNull().default("pending"),
    transferredAt: at("transferred_at"),
    confirmedAt: at("confirmed_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check("settlements_shape", sql`${t.amountMinor} > 0 and ${t.fromUser} <> ${t.toUser}`),
    index("settlements_group_idx").on(t.groupId, t.status),
    index("settlements_from_idx").on(t.fromUser),
    index("settlements_to_idx").on(t.toUser),
  ],
);

export const fxRates = pgTable(
  "fx_rates",
  {
    date: date("date").notNull(),
    base: text("base").notNull(),
    quote: text("quote").notNull(),
    rate: numeric("rate", { precision: 20, scale: 10 }).notNull(),
    source: text("source").notNull(),
  },
  (t) => [primaryKey({ columns: [t.base, t.quote, t.date] })],
);

export const specialDays = pgTable(
  "special_days",
  {
    id: id(),
    groupId: uuid("group_id").references((): AnyPgColumn => groups.id, { onDelete: "cascade" }),
    ownerId: uuid("owner_id").references(() => users.id, { onDelete: "cascade" }),
    kind: specialDayKind("kind").notNull(),
    name: text("name").notNull(),
    date: date("date").notNull(),
    repeat: specialDayRepeat("repeat").notNull(),
    countSince: boolean("count_since").notNull().default(false),
    createdBy: ref("created_by", () => users.id).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check("special_days_one_owner", sql`num_nonnulls(${t.groupId}, ${t.ownerId}) = 1`),
    index("special_days_group_idx").on(t.groupId, t.date),
    index("special_days_owner_idx").on(t.ownerId, t.date),
    index("special_days_creator_idx").on(t.createdBy),
  ],
);

export const activityLog = pgTable(
  "activity_log",
  {
    id: id(),
    groupId: owned("group_id", () => groups.id),
    actorId: ref("actor_id", () => users.id).notNull(),
    entity: activityEntity("entity").notNull(),
    entityId: uuid("entity_id").notNull(),
    action: activityAction("action").notNull(),
    diff: jsonb("diff"),
    createdAt: createdAt(),
  },
  (t) => [
    index("activity_log_group_idx").on(t.groupId, t.createdAt),
    index("activity_log_actor_idx").on(t.actorId),
    index("activity_log_entity_idx").on(t.entity, t.entityId),
  ],
);

export const notificationPrefs = pgTable(
  "notification_prefs",
  {
    userId: owned("user_id", () => users.id),
    kind: text("kind").notNull(),
    enabled: boolean("enabled").notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.kind] })],
);

export const remindersSent = pgTable(
  "reminders_sent",
  {
    eventId: owned("event_id", () => events.id),
    userId: owned("user_id", () => users.id),
    occurrenceStart: at("occurrence_start").notNull(),
    minutesBefore: integer("minutes_before").notNull(),
    sentAt: at("sent_at").notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.eventId, t.userId, t.occurrenceStart, t.minutesBefore] }),
    index("reminders_sent_user_idx").on(t.userId),
  ],
);

export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: id(),
    userId: owned("user_id", () => users.id),
    endpoint: text("endpoint").notNull().unique(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    lastOkAt: at("last_ok_at"),
    createdAt: createdAt(),
  },
  (t) => [index("push_subscriptions_user_idx").on(t.userId)],
);

export const dataExports = pgTable(
  "exports",
  {
    id: id(),
    groupId: uuid("group_id").references(() => groups.id, { onDelete: "cascade" }),
    userId: owned("user_id", () => users.id),
    path: text("path").notNull(),
    expiresAt: at("expires_at").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("exports_group_idx").on(t.groupId),
    index("exports_user_idx").on(t.userId),
    index("exports_expires_idx").on(t.expiresAt),
  ],
);

// Uploads for hosts without a lasting disk (docs/decisions/019).
export const storedFiles = pgTable("stored_files", {
  key: text("key").primaryKey(),
  data: bytea("data").notNull(),
  createdAt: createdAt(),
});
