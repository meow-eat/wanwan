import { describe, expect, it } from "vitest";

import { avatarVersion, avatarVersionOf } from "./avatar-version";

describe("avatarVersion", () => {
  it("is the last part of the base, so a new upload gives a new version", () => {
    expect(avatarVersion("avatars/u1/v1")).toBe("v1");
    expect(avatarVersion("avatars/u1/v2")).not.toBe(avatarVersion("avatars/u1/v1"));
  });

  it("gives null for no photo and never the path", () => {
    expect(avatarVersionOf(null)).toBeNull();
    expect(avatarVersionOf("avatars/u1/v1")).toBe("v1");
  });
});
