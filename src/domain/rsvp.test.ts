import { describe, expect, it } from "vitest";

import { groupByAnswer } from "./rsvp";

describe("groupByAnswer", () => {
  it("puts each member under their answer and the rest under no reply", () => {
    const groups = groupByAnswer([
      { id: 1, answer: "maybe" },
      { id: 2, answer: null },
      { id: 3, answer: "going" },
      { id: 4, answer: "going" },
    ]);
    expect(groups.going.map((m) => m.id)).toEqual([3, 4]);
    expect(groups.maybe.map((m) => m.id)).toEqual([1]);
    expect(groups.not_going).toEqual([]);
    expect(groups.no_reply.map((m) => m.id)).toEqual([2]);
  });
});
