/** Query parameter that carries "where to go after signing in". */
export const NEXT_PARAM = "next";

const PLACEHOLDER_ORIGIN = "http://return-path.invalid";

/**
 * Accepts only a path on this site. Parsing against a placeholder origin catches the tricks that
 * a prefix check misses (`//evil.example`, `/\evil.example`, `https:...`): if the origin changes,
 * the value points elsewhere. This stops open redirects after login.
 */
export function safeReturnPath(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) {
    return undefined;
  }
  if (value.includes("\\")) return undefined;
  const url = new URL(value, PLACEHOLDER_ORIGIN);
  if (url.origin !== PLACEHOLDER_ORIGIN) return undefined;
  return `${url.pathname}${url.search}`;
}

/** `path` with the return path attached, or `path` alone when there is none. */
export function withNext(path: string, next: string | undefined): string {
  return next ? `${path}?${NEXT_PARAM}=${encodeURIComponent(next)}` : path;
}
