import { sql } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { POST as loginRoute } from "@/app/api/auth/login/route";
import { POST as logoutRoute } from "@/app/api/auth/logout/route";
import { POST as recoverRoute } from "@/app/api/auth/recover/route";
import { POST as signupRoute } from "@/app/api/auth/signup/route";
import { GET as healthRoute } from "@/app/api/health/route";
import { POST as changePasswordRoute } from "@/app/api/me/password/route";
import { POST as newCodeRoute } from "@/app/api/me/recovery-code/route";
import { GET as getMe, PATCH as patchMe } from "@/app/api/me/route";
import { getDb } from "@/db/client";
import { owner, truncate } from "@/test/owner-db";

import { type AuthDeps, authDeps } from "./deps";
import { login, signup as signupService } from "./service";
import { resolveSession } from "./sessions";

const ORIGIN = "http://localhost:3000";
const PASSWORD = "password123";

type Options = { method?: string; body?: unknown; cookie?: string; ip?: string; origin?: string };

function request({ method = "POST", body, cookie, ip = "10.0.0.1", origin = ORIGIN }: Options) {
  return new Request(`${ORIGIN}/api/test`, {
    method,
    headers: { origin, "x-forwarded-for": ip, ...(cookie ? { cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

const cookieOf = (response: Response) => response.headers.get("set-cookie")!.split(";")[0]!;

async function signup(username = "pim") {
  const response = await signupRoute(
    request({ body: { username, nickname: "พิม", password: PASSWORD, timezone: "Asia/Tokyo" } }),
  );
  const { recoveryCode } = (await response.json()) as { recoveryCode: string };
  return { response, recoveryCode, cookie: cookieOf(response) };
}

const logIn = (password = PASSWORD, username = "pim", ip?: string) =>
  loginRoute(request({ body: { username, password }, ip }));

const me = (cookie: string) => getMe(request({ method: "GET", cookie }));

beforeEach(async () => {
  await truncate("users, rate_limits");
});

afterAll(async () => {
  await truncate("users, rate_limits");
});

describe("signup, login, logout", () => {
  it("runs the whole cycle", async () => {
    const { response, recoveryCode, cookie } = await signup("Pim");
    expect(response.status).toBe(201);
    expect(recoveryCode.split(" ")).toHaveLength(8);
    expect(response.headers.get("set-cookie")).toMatch(/HttpOnly; SameSite=Lax; Max-Age=2592000/);

    const profile = (await (await me(cookie)).json()) as { user: Record<string, unknown> };
    expect(profile.user).toMatchObject({ username: "pim", timezone: "Asia/Tokyo" });
    expect(JSON.stringify(profile)).not.toMatch(/argon2/);

    expect((await logoutRoute(request({ cookie }))).status).toBe(200);
    expect((await me(cookie)).status).toBe(401);

    const again = await logIn(PASSWORD, "PIM");
    expect(again.status).toBe(200);
    expect((await me(cookieOf(again))).status).toBe(200);
  });

  it("stores only hashes", async () => {
    const { cookie, recoveryCode } = await signup();
    const token = cookie.split("=")[1]!.split(".")[0]!;
    const rows = await getDb().execute(
      sql`select s.id, u.password_hash, u.recovery_code_hash from sessions s join users u on u.id = s.user_id`,
    );
    const stored = JSON.stringify(rows.rows);
    expect(stored).not.toContain(token);
    expect(stored).not.toContain(PASSWORD);
    expect(stored).not.toContain(recoveryCode);
  });

  it("rejects a taken username and suggests others", async () => {
    await signup();
    const response = await signupRoute(
      request({ body: { username: "pim", nickname: "x", password: PASSWORD } }),
    );
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({
      error: { code: "USERNAME_TAKEN", suggestions: ["pim_", "pim2"] },
    });
  });

  it("reports every invalid field", async () => {
    const response = await signupRoute(
      request({ body: { username: "a b", nickname: " ", password: "abc" } }),
    );
    expect(await response.json()).toMatchObject({
      error: {
        code: "VALIDATION",
        fields: { username: "usernameFormat", nickname: "required", password: "passwordShort" },
      },
    });
  });

  it("rejects writes from another origin", async () => {
    const response = await loginRoute(
      request({ body: { username: "pim", password: PASSWORD }, origin: "https://evil.example" }),
    );
    expect(response.status).toBe(403);
  });

  it("rejects a tampered cookie", async () => {
    const { cookie } = await signup();
    expect((await me(`${cookie}x`)).status).toBe(401);
    expect((await me("wanwan_session=abc")).status).toBe(401);
  });
});

describe("rate limits", () => {
  const code = async (response: Response) =>
    ((await response.json()) as { error: { code: string; attemptsLeft?: number } }).error;

  it("pauses a username after five wrong passwords, even for the right one", async () => {
    await signup();
    for (const left of [4, 3, 2, 1]) {
      expect(await code(await logIn("wrong-password"))).toMatchObject({ attemptsLeft: left });
    }
    expect((await logIn("wrong-password")).status).toBe(429);
    expect((await logIn()).status).toBe(429);
  });

  it("lifts the pause after five minutes", async () => {
    await signup();
    let now = new Date("2026-12-17T10:00:00Z");
    const deps: AuthDeps = { ...authDeps(), clock: { now: () => now } };
    const attempt = (password: string) =>
      login(
        deps,
        { username: "pim", password, turnstileToken: "" },
        { ip: "1.1.1.1", userAgent: null },
      );
    for (let i = 0; i < 5; i++) await expect(attempt("wrong-password")).rejects.toThrow();
    now = new Date("2026-12-17T10:04:59Z");
    await expect(attempt(PASSWORD)).rejects.toMatchObject({ code: "RATE_LIMITED" });
    now = new Date("2026-12-17T10:05:00Z");
    await expect(attempt(PASSWORD)).resolves.toHaveProperty("cookie");
  });

  it("does not count successful logins against the IP", async () => {
    await signup();
    for (let i = 0; i < 22; i++) expect((await logIn()).status).toBe(200);
  });

  it("limits failures per IP across usernames", async () => {
    for (let i = 0; i < 20; i++) await logIn("wrong-password", `user${i}`, "10.9.9.9");
    expect((await logIn("wrong-password", "another", "10.9.9.9")).status).toBe(429);
  });

  it("applies the limit to parallel guesses", async () => {
    await signup();
    const results = await Promise.all(Array.from({ length: 12 }, () => logIn("wrong-password")));
    expect(results.filter((r) => r.status === 401)).toHaveLength(4);
  });

  it("refuses a failed bot check", async () => {
    const deps: AuthDeps = { ...authDeps(), verifyHuman: async () => false };
    await expect(
      login(
        deps,
        { username: "pim", password: PASSWORD, turnstileToken: "" },
        { ip: "1.1.1.1", userAgent: null },
      ),
    ).rejects.toMatchObject({ code: "BOT_CHECK_FAILED" });
  });
});

describe("recovery", () => {
  const recover = (recoveryCode: string, ip?: string) =>
    recoverRoute(
      request({ body: { username: "pim", recoveryCode, newPassword: "brand-new-pass" }, ip }),
    );

  it("sets a new password, rotates the code and ends all sessions", async () => {
    const { recoveryCode, cookie } = await signup();
    const response = await recover(`  ${recoveryCode.toUpperCase()}  `);
    expect(response.status).toBe(200);
    const next = (await response.json()) as { recoveryCode: string };
    expect(next.recoveryCode).not.toBe(recoveryCode);
    expect((await me(cookie)).status).toBe(401);
    expect((await logIn("brand-new-pass")).status).toBe(200);
    expect((await recover(recoveryCode)).status).toBe(401);
  });

  it("allows three tries an hour", async () => {
    await signup();
    for (let i = 0; i < 3; i++) expect((await recover("wrong words")).status).toBe(401);
    expect((await recover("wrong words")).status).toBe(429);
  });
});

describe("account", () => {
  it("needs a session", async () => {
    expect((await patchMe(request({ method: "PATCH", body: { nickname: "x" } }))).status).toBe(401);
  });

  it("updates only the fields that were sent", async () => {
    const { cookie } = await signup();
    await patchMe(request({ method: "PATCH", cookie, body: { hideByDefault: true } }));
    const profile = (await (await me(cookie)).json()) as { user: Record<string, unknown> };
    expect(profile.user).toMatchObject({ hideByDefault: true, nickname: "พิม" });
  });

  it("changes the password and signs out other devices only", async () => {
    const { cookie } = await signup();
    const other = cookieOf(await logIn());
    const wrong = await changePasswordRoute(
      request({ cookie, body: { password: "nope", newPassword: "brand-new-pass" } }),
    );
    expect(wrong.status).toBe(403);
    const ok = await changePasswordRoute(
      request({ cookie, body: { password: PASSWORD, newPassword: "brand-new-pass" } }),
    );
    expect(ok.status).toBe(200);
    expect((await me(cookie)).status).toBe(200);
    expect((await me(other)).status).toBe(401);
  });

  it("issues a new recovery code only with the password", async () => {
    const { cookie, recoveryCode } = await signup();
    const response = await newCodeRoute(request({ cookie, body: { password: PASSWORD } }));
    const next = (await response.json()) as { recoveryCode: string };
    expect(next.recoveryCode).not.toBe(recoveryCode);
  });
});

describe("sessions", () => {
  it("roll forward when used and expire when idle", async () => {
    const { cookie } = await signup();
    const value = cookie.split("=")[1]!;
    const at = (days: number): AuthDeps => ({
      ...authDeps(),
      clock: { now: () => new Date(Date.now() + days * 86_400_000) },
    });
    expect(await resolveSession(at(29), value)).not.toBeNull();
    expect(await resolveSession(at(58), value)).not.toBeNull();
    expect(await resolveSession(at(89), value)).toBeNull();
  });
});

describe("review findings", () => {
  const meta = { ip: "7.7.7.7", userAgent: null };
  const credentials = (username: string, password = PASSWORD) => ({
    username,
    password,
    turnstileToken: "",
  });

  it("lets a recovery code be used only once, even in parallel", async () => {
    const { recoveryCode } = await signup();
    const results = await Promise.all(
      ["10.1.0.1", "10.1.0.2"].map((ip) =>
        recoverRoute(
          request({ body: { username: "pim", recoveryCode, newPassword: "brand-new-pass" }, ip }),
        ),
      ),
    );
    expect(results.map((r) => r.status).sort()).toEqual([200, 401]);
  });

  it("does not let a successful login restart the IP window", async () => {
    await signup();
    let now = new Date("2026-12-17T10:00:00Z");
    const deps: AuthDeps = { ...authDeps(), clock: { now: () => now } };
    for (let i = 0; i < 19; i++) {
      await expect(login(deps, credentials(`user${i}`, "wrong-pass"), meta)).rejects.toThrow();
    }
    now = new Date("2026-12-17T10:59:00Z");
    await login(deps, credentials("pim"), meta);
    now = new Date("2026-12-17T11:01:00Z");
    for (const name of ["late1", "late2"]) {
      await expect(login(deps, credentials(name, "wrong-pass"), meta)).rejects.toMatchObject({
        code: "BAD_CREDENTIALS",
      });
    }
  });

  it("does not spend the IP allowance on a paused username", async () => {
    await signup();
    await signup("nook");
    for (let i = 0; i < 30; i++) await logIn("wrong-password", "pim", "10.2.0.1");
    expect((await logIn(PASSWORD, "nook", "10.2.0.1")).status).toBe(200);
  });

  it("creates no account when the session cannot be created", async () => {
    const deps = { ...authDeps(), sessionSecret: undefined as unknown as string };
    await expect(
      signupService(
        deps,
        { ...credentials("half"), nickname: "x", timezone: "Asia/Bangkok" },
        meta,
      ),
    ).rejects.toThrow();
    const rows = await getDb().execute(sql`select 1 from users where username = 'half'`);
    expect(rows.rows).toHaveLength(0);
  });

  it("lets a group's primary special day be deleted", async () => {
    await signup();
    await owner.db.execute(sql`
      with u as (select id from users limit 1),
      g as (insert into groups (kind, name, owner_id) select 'duo', 'us', id from u returning id),
      d as (insert into special_days (group_id, kind, name, date, repeat, created_by)
            select g.id, 'anniversary', 'day', '2026-01-01', 'yearly', u.id from g, u returning id)
      select 1 from d`);
    await owner.db.execute(
      sql`update groups set primary_special_day_id = (select id from special_days limit 1)`,
    );
    await owner.db.execute(sql`delete from special_days`);
    const rows = await owner.db.execute(sql`select primary_special_day_id as day from groups`);
    expect(rows.rows).toEqual([{ day: null }]);
    await owner.db.execute(sql`delete from groups`);
  });
});

describe("health", () => {
  it("reports the database and disk", async () => {
    const response = await healthRoute(request({ method: "GET" }));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: "ok", db: { status: "ok" } });
  });
});
