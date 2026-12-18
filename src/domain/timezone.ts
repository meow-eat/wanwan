/** The one place that picks how dates are written, so a locale setting later changes one line. */
const DATE_LOCALE = "en-GB";

export function isValidTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat(DATE_LOCALE, { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export function timezoneCity(value: string): string {
  return (value.split("/").pop() ?? value).replaceAll("_", " ");
}

export function formatDay(value: Date, timeZone: string): string {
  return new Intl.DateTimeFormat(DATE_LOCALE, {
    timeZone,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(value);
}

/** The heading of the Today page: weekday, month and day. */
export function formatToday(value: Date, timeZone: string): string {
  return new Intl.DateTimeFormat(DATE_LOCALE, {
    timeZone,
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(value);
}
