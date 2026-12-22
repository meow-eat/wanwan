import { describe, expect, it } from "vitest";

import { contentSecurityPolicy } from "./security-headers";

describe("content security policy", () => {
  it("lets scripts run only with the nonce, and frames only Turnstile", () => {
    const policy = contentSecurityPolicy("abc");
    expect(policy).toContain("script-src 'self' 'nonce-abc' 'strict-dynamic';");
    expect(policy).toContain("frame-src https://challenges.cloudflare.com;");
    expect(policy).not.toContain("unsafe-eval");
  });

  it("allows eval for the dev server only", () => {
    expect(contentSecurityPolicy("abc", { dev: true })).toContain("'unsafe-eval'");
  });
});
