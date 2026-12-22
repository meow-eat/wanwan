import { describe, expect, it } from "vitest";

import { sourceChips, sourceOfEvent } from "./sources";

const none = { groupId: null, groupName: null, groupKind: null, groupColor: null, isMine: true };

describe("the chips of the calendar", () => {
  it("has own first, then the duo, groups and special days, each once", () => {
    const groups = [
      { id: "g1", name: "Crew", kind: "friends", color: "group-purple" },
      { id: "g2", name: "Us", kind: "duo", color: "group-duo" },
    ] as const;
    const old = { groupId: "g3", groupName: "Trip", groupKind: "friends" } as const;
    const chips = sourceChips(groups, [none, { ...old, groupColor: "group-green", isMine: true }]);
    expect(chips.map((chip) => chip.label)).toEqual([
      "Just me",
      "My person",
      "Crew",
      "Trip",
      "Special days",
    ]);
  });
});

describe("whose event it is", () => {
  const personal = { groupId: null, groupName: null, groupKind: null, groupColor: null };

  it("puts the other person's own events under My person, with the duo's events", () => {
    const theirs = sourceOfEvent({ ...personal, isMine: false });
    const shared = sourceOfEvent({
      groupId: "g2",
      groupName: "Us",
      groupKind: "duo",
      groupColor: "group-duo",
      isMine: true,
    });
    expect(theirs).toMatchObject({ label: "My person", kind: "duo", key: shared.key });
    expect(sourceOfEvent({ ...personal, isMine: true }).label).toBe("Just me");
  });
});
