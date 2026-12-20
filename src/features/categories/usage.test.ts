import { describe, expect, it } from "vitest";

import { usageLine, usageSentence } from "./usage";

describe("usage text", () => {
  it("shows both parts, with the right plural", () => {
    expect(usageLine({ wishCount: 6, eventCount: 1 })).toBe("6 wishes · 1 event");
    expect(usageSentence({ wishCount: 1, eventCount: 4 })).toBe("1 wish and 4 events");
  });

  it("leaves out a part that is zero", () => {
    expect(usageLine({ wishCount: 0, eventCount: 9 })).toBe("9 events");
    expect(usageSentence({ wishCount: 2, eventCount: 0 })).toBe("2 wishes");
  });

  it("says so when nothing uses it", () => {
    expect(usageLine({ wishCount: 0, eventCount: 0 })).toBe("Not used yet");
    expect(usageSentence({ wishCount: 0, eventCount: 0 })).toBe("");
  });
});
