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
  // SPEC Limits: a plan covers at most one year.
  plan: { maxDays: 366 },
  health: { diskWarnPercent: 80 },
  toastMs: 3000,
} as const;
