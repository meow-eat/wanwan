import type { Viewer } from "@/features/events/server/service";
import { AppError } from "@/lib/errors";

/** The error code a call fails with, or "OK" when it does not fail. Other errors are thrown on. */
export async function codeOf(run: () => Promise<unknown>) {
  try {
    await run();
  } catch (error) {
    if (error instanceof AppError) return error.code;
    throw error;
  }
  return "OK";
}

/** Someone asking, in Bangkok unless a test says otherwise. Fits the to-do and Today services too. */
export const viewerOf = (id: string, over: Partial<Viewer> = {}): Viewer => ({
  id,
  timezone: "Asia/Bangkok",
  hideByDefault: false,
  ...over,
});
