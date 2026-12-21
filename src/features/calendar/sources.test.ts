import { describe, expect, it } from "vitest";

import { sourceChips } from "./sources";

const none = { groupId: null, groupName: null, groupKind: null, groupColor: null };

describe("the chips of the calendar", () => {
  it("has own first, then the duo, groups and special days, each once", () => {
    const groups = [
      { id: "g1", name: "Crew", kind: "friends", color: "group-purple" },
      { id: "g2", name: "Us", kind: "duo", color: "group-duo" },
    ] as const;
    const old = { groupId: "g3", groupName: "Trip", groupKind: "friends" } as const;
    const chips = sourceChips(groups, [none, { ...old, groupColor: "group-green" }]);
    expect(chips.map((chip) => chip.label)).toEqual([
      "Just me",
      "My person",
      "Crew",
      "Trip",
      "Special days",
    ]);
  });
});
