import { eq } from "drizzle-orm";

import { POST as signupRoute } from "@/app/api/auth/signup/route";
import { users } from "@/db/schema";

import { owner } from "./owner-db";

export const ORIGIN = "http://localhost:3000";

/** A real account made through the sign-up route; returns its id and session cookie. */
export async function signUp(username: string) {
  const response = await signupRoute(
    new Request(`${ORIGIN}/api/test`, {
      method: "POST",
      headers: { origin: ORIGIN },
      body: JSON.stringify({
        username,
        nickname: username,
        password: "password123",
        timezone: "Asia/Bangkok",
      }),
    }),
  );
  const [user] = await owner.db.select().from(users).where(eq(users.username, username));
  return { id: user!.id, cookie: response.headers.get("set-cookie")!.split(";")[0]! };
}
