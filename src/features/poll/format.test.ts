import { describe, expect, it } from "vitest";

import { pollDateLabel } from "./format";

const TODAY = "2027-03-01";
const label = (
  startDate: string,
  endDate = startDate,
  startTime: string | null = null,
  endTime: string | null = null,
) => pollDateLabel({ startDate, endDate, startTime, endTime }, TODAY);

describe("pollDateLabel", () => {
  it("writes one timed day", () => {
    expect(label("2027-12-31", "2027-12-31", "19:00", "22:00")).toEqual({
      short: "Fri, Dec 31 · 19:00",
      weekday: "Fri",
      day: "31",
      text: "Dec 31 · 19:00–22:00",
    });
  });

  it("writes several all-day days as a range with how many", () => {
    expect(label("2027-12-25", "2027-12-26")).toEqual({
      short: "Dec 25 to Dec 26",
      weekday: "Sat–Sun",
      day: "25–26",
      text: "Dec 25 to Dec 26 · all day · 2 days",
    });
  });

  it("writes a date that runs over several timed days, with the year when it is another", () => {
    expect(label("2027-12-31", "2028-01-02", "18:00", "12:00").text).toBe(
      "Dec 31 18:00 to Jan 2, 2028 12:00 · 3 days",
    );
  });
});
