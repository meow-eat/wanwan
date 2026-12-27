import { describe, expect, it } from "vitest";

import { withNewest } from "./use-thread";

const page = (ids: string[], nextCursor: string | null = null) => ({
  comments: ids.map((id) => ({ id, nickname: "pim", body: id, createdAt: "", mine: true })),
  nextCursor,
  total: ids.length,
});
const idsOf = (thread: ReturnType<typeof page>) => thread.comments.map((c) => c.id);

describe("withNewest", () => {
  it("keeps older pages that still touch the newest one", () => {
    const merged = withNewest(page(["1", "2", "3"]), page(["2", "3", "4"], "2"));
    expect(idsOf(merged)).toEqual(["1", "2", "3", "4"]);
    expect(merged.nextCursor).toBeNull();
  });

  it("starts over when so many arrived that there would be a gap", () => {
    const merged = withNewest(page(["1", "2"]), page(["8", "9"], "8"));
    expect(idsOf(merged)).toEqual(["8", "9"]);
    expect(merged.nextCursor).toBe("8");
  });
});
