import { describe, expect, it } from "vitest";

import { attemptsLeft, retryAfterMinutes } from "./rate-limit";
import { generateRecoveryWords, normalizeRecoveryCode } from "./recovery-code";
import { isExpired, needsTouch, sessionExpiry, sessionMaxAgeSeconds } from "./session";
import { isValidTimezone, timezoneCity } from "./timezone";
import { usernameCandidates } from "./username";

const now = new Date("2026-12-17T10:00:00Z");

describe("session", () => {
  it("gives the cookie the same length as the session", () => {
    const start = new Date("2027-01-01T00:00:00Z");
    expect(sessionMaxAgeSeconds(30) * 1000).toBe(
      sessionExpiry(start, 30).getTime() - start.getTime(),
    );
  });

  it("expires after the ttl", () => {
    const expiry = sessionExpiry(now, 30);
    expect(expiry.toISOString()).toBe("2027-01-16T10:00:00.000Z");
    expect(isExpired(expiry, now)).toBe(false);
    expect(isExpired(expiry, expiry)).toBe(true);
  });

  it("is only touched once per interval", () => {
    expect(needsTouch(now, new Date("2026-12-18T09:59:59Z"), 24)).toBe(false);
    expect(needsTouch(now, new Date("2026-12-18T10:00:00Z"), 24)).toBe(true);
  });
});

describe("recovery code", () => {
  it("picks the requested number of words", () => {
    let i = 0;
    expect(generateRecoveryWords(["a", "b", "c"], 4, (max) => i++ % max)).toEqual([
      "a",
      "b",
      "c",
      "a",
    ]);
  });

  it("rejects a broken random source", () => {
    expect(() => generateRecoveryWords(["a"], 1, () => 5)).toThrow();
  });

  it("normalizes retyped codes", () => {
    expect(normalizeRecoveryCode("  1 Maple, 2 OTTER\n3.cocoa ")).toBe("maple otter cocoa");
    expect(normalizeRecoveryCode("123")).toBe("");
  });
});

describe("username candidates", () => {
  it("stays within the maximum length", () => {
    const list = usernameCandidates("a".repeat(20), 20);
    expect(list.every((u) => u.length <= 20)).toBe(true);
    expect(usernameCandidates("pim", 20)[0]).toBe("pim_");
  });
});

describe("rate limit", () => {
  it("never reports negative attempts", () => {
    expect(attemptsLeft(2, 5)).toBe(3);
    expect(attemptsLeft(9, 5)).toBe(0);
  });

  it("rounds the wait up to whole minutes", () => {
    expect(retryAfterMinutes(now, 300, new Date("2026-12-17T10:00:01Z"))).toBe(5);
    expect(retryAfterMinutes(now, 300, new Date("2026-12-17T11:00:00Z"))).toBe(1);
  });
});

describe("timezone", () => {
  it("validates IANA names", () => {
    expect(isValidTimezone("Asia/Bangkok")).toBe(true);
    expect(isValidTimezone("Mars/Base")).toBe(false);
  });

  it("shows the city", () => {
    expect(timezoneCity("America/New_York")).toBe("New York");
    expect(timezoneCity("UTC")).toBe("UTC");
  });
});
