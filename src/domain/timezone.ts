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
