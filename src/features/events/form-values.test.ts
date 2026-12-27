import { describe, expect, it } from "vitest";

import { blankValues, switchMode, toRequestBody, valuesOfEvent } from "./form-values";

const blank = blankValues({ date: "2027-03-05", hidden: false });

describe("toRequestBody", () => {
  it("sends no clock and no zone for an all-day event", () => {
    expect(
      toRequestBody({ ...blank, title: "Hotpot", timed: false }, "Asia/Bangkok"),
    ).toMatchObject({
      startTime: null,
      endTime: null,
      tz: null,
      repeat: null,
    });
  });

  it("sends the clock and the zone for a timed event", () => {
    expect(toRequestBody(blank, "Asia/Bangkok")).toMatchObject({
      startTime: "09:00",
      endTime: "10:00",
      tz: "Asia/Bangkok",
    });
  });

  it("sends the repeat end that was picked, as a number for a count", () => {
    const body = (extra: object) =>
      toRequestBody({ ...blank, repeat: "weekly", ...extra }, "UTC").repeat;
    expect(body({ repeatEnd: "never" })).toEqual({
      frequency: "weekly",
      interval: 1,
      end: { kind: "never" },
    });
    expect(body({ repeatEnd: "count", repeatCount: "4" })).toEqual({
      frequency: "weekly",
      interval: 1,
      end: { kind: "count", count: 4 },
    });
    expect(body({ repeatEnd: "until", repeatUntil: "2027-06-01" })).toEqual({
      frequency: "weekly",
      interval: 1,
      end: { kind: "until", date: "2027-06-01" },
    });
  });
});

describe("valuesOfEvent", () => {
  it("fills the form from a saved event and gives back the same body", () => {
    const event = {
      title: "Hotpot",
      group: {
        id: "g1",
        name: "Crew",
        kind: "friends" as const,
        color: "group-purple" as const,
        archived: false,
      },
      category: { id: "c1", name: "Eat", color: "eat" as const },
      startDate: "2027-03-05",
      endDate: "2027-03-05",
      startTime: "19:00",
      endTime: "21:30",
      place: "Ari",
      link: null,
      note: null,
      repeat: {
        frequency: "monthly" as const,
        interval: 1,
        end: { kind: "count" as const, count: 6 },
      },
      reminderMinutes: [60],
      hidden: true,
    };
    expect(toRequestBody(valuesOfEvent(event), "Asia/Bangkok")).toEqual({
      title: "Hotpot",
      groupId: "g1",
      categoryId: "c1",
      startDate: "2027-03-05",
      endDate: "2027-03-05",
      startTime: "19:00",
      endTime: "21:30",
      tz: "Asia/Bangkok",
      hidden: true,
      repeat: { frequency: "monthly", interval: 1, end: { kind: "count", count: 6 } },
      reminderMinutes: [60],
      place: "Ari",
      link: "",
      note: "",
    });
  });
});

describe("switchMode", () => {
  const own = { ...blank, categoryId: "own-category" };

  it("moves to a friends group for a vote and puts the choice back afterwards", () => {
    const voting = switchMode(own, true, ["crew"], null);
    expect(voting.values).toMatchObject({ finding: true, groupId: "crew", categoryId: null });
    const back = switchMode(voting.values, false, ["crew"], voting.kept);
    expect(back.values).toMatchObject({
      finding: false,
      groupId: null,
      categoryId: "own-category",
    });
  });

  it("leaves a friends group that was already chosen where it is", () => {
    const chosen = { ...own, groupId: "crew" };
    const voting = switchMode(chosen, true, ["crew"], null);
    const back = switchMode(voting.values, false, ["crew"], voting.kept);
    expect(back.values).toMatchObject({ groupId: "crew", categoryId: "own-category" });
  });
});
