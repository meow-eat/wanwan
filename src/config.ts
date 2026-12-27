export const config = {
  username: { min: 3, max: 20, pattern: /^[a-z0-9_]+$/, suggestions: 2 },
  password: { min: 8, max: 128 },
  nickname: { max: 40 },
  group: {
    nameMax: 40,
    maxPerUser: 20,
    maxMembers: 20,
    archiveDays: 30,
    pageSize: 20,
    avatarPreview: 2,
  },
  // SPEC Limits: 20 categories per person and per group.
  category: { maxPerOwner: 20, nameMax: 40 },
  // SPEC Limits: title, note and reminders per event. Place and link have no limit in the spec; the
  // bounds only keep a pasted page from filling a row (decisions/014). A calendar view is at most
  // 42 days, so a list request is cut there.
  event: {
    titleMax: 120,
    noteMax: 2000,
    placeMax: 200,
    linkMax: 2000,
    maxReminders: 3,
    reminderMinutes: [10, 60, 1440],
    defaultReminderMinutes: 60,
    maxWindowDays: 42,
    /** One calendar window never needs more; a guard against a runaway list. */
    maxPerWindow: 500,
    maxRepeatCount: 999,
    /** Every one, or every other one ("Every 2 weeks"). */
    repeatIntervals: [1, 2],
    /** Dates outside this are refused, so a repeat rule never has to look centuries away. */
    firstDate: "2000-01-01",
    lastDate: "2100-12-31",
  },
  // SPEC Limits: the dates offered in one vote.
  poll: { minOptions: 2, maxOptions: 10 },
  // SPEC Limits: a comment. The page size only keeps the thread on the event page short.
  comment: { bodyMax: 1000, pageSize: 20 },
  // SPEC Home: a day shows at most this many colour dots.
  calendar: { maxDots: 3 },
  // SPEC Limits: 50 special days per person and per duo. Dates outside the range are refused so a
  // typo in the year does not put a birthday in the year 0200.
  specialDay: { maxPerOwner: 50, nameMax: 60, firstDate: "1900-01-01", lastDate: "2100-12-31" },
  // SPEC Limits: 100 to-dos per day. Carry-over may go past it (decisions/016): the limit stops adding.
  todo: { maxPerDay: 100, titleMax: 120, firstDate: "1900-01-01", lastDate: "2100-12-31" },
  // My person: the link lasts hours, not days; shared items are kept for a while after removing.
  duo: { inviteHours: 24, keepDays: 30 },
  invite: { expiryDays: [1, 7, 30], defaultExpiryDays: 7, tokenBytes: 16 },
  timezone: { fallback: "Asia/Bangkok", maxLength: 64 },
  session: { tokenBytes: 32, ttlDays: 30, touchAfterHours: 24, userAgentMaxLength: 255 },
  turnstile: { tokenMaxLength: 2048, timeoutMs: 5000 },
  recovery: { words: 8, inputMaxLength: 200 },
  rateLimit: {
    loginPerUsername: { limit: 5, windowSeconds: 5 * 60 },
    loginPerIp: { limit: 20, windowSeconds: 60 * 60 },
    recoverPerUsername: { limit: 3, windowSeconds: 60 * 60 },
    recoverPerIp: { limit: 3, windowSeconds: 60 * 60 },
    badInviteTokenPerIp: { limit: 10, windowSeconds: 60 * 60 },
    /** For visitors whose address is unknown: one allowance for all of them, so it is much higher. */
    badInviteTokenShared: { limit: 200, windowSeconds: 60 * 60 },
  },
  argon2: { memoryCost: 19_456, timeCost: 2, parallelism: 1 },
  photo: {
    maxUploadBytes: 25 * 1024 * 1024,
    /** The browser shrinks to this before upload. */
    clientMaxSide: 2000,
    clientJpegQuality: 0.85,
    maxSide: 2048,
    thumbSide: 480,
    uploadLimit: { limit: 60, windowSeconds: 60 * 60 },
  },
  // SPEC Limits for plans. Task titles and day texts become to-do titles, so they share that limit.
  plan: {
    maxDays: 366,
    maxActive: 20,
    maxTasks: 30,
    maxTodos: 1000,
    titleMax: 60,
    archivedPageSize: 20,
  },
  health: { diskWarnPercent: 80 },
  toastMs: 3000,
} as const;
