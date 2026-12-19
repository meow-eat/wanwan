import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { routes } from "@/routes";

import { SESSION_COOKIE } from "./cookie";
import { authDeps } from "./deps";
import { resolveSession } from "./sessions";

/** For Server Components. Cached so one page render resolves the session once. */
export const getCurrentUser = cache(async () => {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  return (await resolveSession(authDeps(), value))?.user ?? null;
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect(routes.login);
  return user;
}

export async function requireGuest() {
  if (await getCurrentUser()) redirect(routes.home);
}
