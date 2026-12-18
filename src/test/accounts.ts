import { eq } from "drizzle-orm";

import { POST as signupRoute } from "@/app/api/auth/signup/route";
import { users } from "@/db/schema";

import { owner } from "./owner-db";

export const ORIGIN = "http://localhost:3000";

export type Account = { id: string; cookie: string };

/** A JSON request as the browser sends it, with the session cookie when there is one. */
export function jsonRequest(method: string, cookie: string, body?: unknown, ip?: string) {
  return new Request(`${ORIGIN}/api/test`, {
    method,
    headers: {
      origin: ORIGIN,
      ...(cookie ? { cookie } : {}),
      ...(ip ? { "x-forwarded-for": ip } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

/** Signs up through the real route, so the session cookie is a real one. */
export async function signUp(username: string): Promise<Account> {
  const response = await signupRoute(
    jsonRequest("POST", "", {
      username,
      nickname: username,
      password: "password123",
      timezone: "Asia/Bangkok",
    }),
  );
  const cookie = response.headers.get("set-cookie")!.split(";")[0]!;
  const [user] = await owner.db.select().from(users).where(eq(users.username, username));
  return { id: user!.id, cookie };
}
