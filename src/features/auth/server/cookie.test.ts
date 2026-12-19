import { describe, expect, it } from "vitest";

import { config } from "@/config";
import { sessionExpiry, sessionMaxAgeSeconds } from "@/domain/session";

import { SESSION_COOKIE, sessionCookieOptions, sessionSetCookie } from "./cookie";

const maxAge = sessionMaxAgeSeconds(config.session.ttlDays);

describe("session cookie", () => {
  it("lasts as long as the session in the database", () => {
    const start = new Date("2027-01-01T00:00:00Z");
    const lifetime = sessionExpiry(start, config.session.ttlDays).getTime() - start.getTime();
    expect(sessionCookieOptions("https://wanwan.example").maxAge * 1000).toBe(lifetime);
  });

  it("sets the signed value with the session lifetime, over https", () => {
    expect(sessionSetCookie("abc.def", "https://wanwan.example")).toBe(
      `${SESSION_COOKIE}=abc.def; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}; Secure`,
    );
  });

  it("leaves out Secure on plain-HTTP LAN testing", () => {
    expect(sessionSetCookie("abc.def", "http://192.168.1.5:3000")).not.toContain("Secure");
  });

  it("clears the cookie with Max-Age=0", () => {
    expect(sessionSetCookie(null, "https://wanwan.example")).toBe(
      `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Secure`,
    );
  });

  it("agrees with the options the proxy uses to roll the cookie", () => {
    const options = sessionCookieOptions("https://wanwan.example");
    const header = sessionSetCookie("x", "https://wanwan.example");
    expect(options).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge,
    });
    expect(header).toContain(`Max-Age=${options.maxAge}`);
  });
});
