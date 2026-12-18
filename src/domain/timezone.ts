export function isValidTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** "Asia/Bangkok" -> "Bangkok" */
export function timezoneCity(value: string): string {
  return (value.split("/").pop() ?? value).replaceAll("_", " ");
}

/** "31 Mar 2027" in the viewer's time zone. */
export function formatDay(value: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(value);
}
