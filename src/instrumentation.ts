/** Runs once when the server starts, so a bad configuration fails there and not on a request. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { env } = await import("./lib/env");
  env();
}
