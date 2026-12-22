const LOCALE = "en-US";

/** "Dec 22": a day with no weekday and no year, for "Today, Dec 22". */
export const formatPlainMonthDay = (value: string, withYear = false) =>
  new Intl.DateTimeFormat(LOCALE, {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: withYear ? "numeric" : undefined,
  }).format(new Date(`${value}T00:00:00Z`));
