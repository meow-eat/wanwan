import { describe, expect, it } from "vitest";

import { pasteList, splitBounds, splitRange } from "./plan-fill";

/** Mon 14 to Mon 21 Dec 2026, so one weekend. */
const days = [14, 15, 16, 17, 18, 19, 20, 21].map((d) => `2026-12-${d}`);
const read = { what: "Read", from: "Ch. 1", to: "Ch. 12", skipWeekends: false };
const titles = (result: ReturnType<typeof splitRange>) => result!.entries.map((e) => e.title);

describe("pasteList", () => {
  it("fills the days in order, skipping blank lines, and counts the empty days", () => {
    const result = pasteList(" one \n\ntwo\n", days);
    expect(result.entries).toEqual([
      { date: "2026-12-14", title: "one" },
      { date: "2026-12-15", title: "two" },
    ]);
    expect(result).toMatchObject({ emptyDays: 6, leftOver: 0 });
  });

  it("says how many lines did not fit", () => {
    expect(pasteList("a\nb\nc", days.slice(0, 2))).toMatchObject({ emptyDays: 0, leftOver: 1 });
  });
});

describe("splitBounds", () => {
  it("reads the word and the two numbers", () => {
    expect(splitBounds("Ch. 1", "Ch. 12")).toEqual({ label: "Ch.", first: 1, last: 12 });
  });

  it("refuses a different word, a falling number or no number", () => {
    expect(splitBounds("Ch. 1", "Unit 3")).toBeNull();
    expect(splitBounds("Ch. 5", "Ch. 2")).toBeNull();
    expect(splitBounds("Ch.", "Ch. 2")).toBeNull();
  });
});

describe("splitRange", () => {
  it("spreads evenly, the longer days first", () => {
    const result = splitRange({ ...read, perDay: "even" }, days.slice(0, 5));
    expect(titles(result)).toEqual([
      "Read ch. 1–3",
      "Read ch. 4–6",
      "Read ch. 7–8",
      "Read ch. 9–10",
      "Read ch. 11–12",
    ]);
  });

  it("uses one day each when there are more days than numbers", () => {
    const result = splitRange({ ...read, to: "Ch. 2", perDay: "even" }, days);
    expect(titles(result)).toEqual(["Read ch. 1", "Read ch. 2"]);
    expect(result).toMatchObject({ emptyDays: 6, leftOver: 0 });
  });

  it("puts a set number on each day and reports what does not fit", () => {
    const result = splitRange({ ...read, perDay: 2 }, days.slice(0, 3));
    expect(titles(result)).toEqual(["Read ch. 1–2", "Read ch. 3–4", "Read ch. 5–6"]);
    expect(result).toMatchObject({ leftOver: 6 });
  });

  it("skips weekends when asked", () => {
    const result = splitRange({ ...read, perDay: 2, skipWeekends: true }, days);
    expect(result!.entries.map((e) => e.date)).toEqual([...days.slice(0, 5), "2026-12-21"]);
  });

  it("is null for bounds it cannot read", () => {
    expect(splitRange({ ...read, from: "start", perDay: 1 }, days)).toBeNull();
  });
});
