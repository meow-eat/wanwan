import { describe, expect, it } from "vitest";

import {
  type EventWhen,
  formatEventWhen,
  formatPlainDay,
  repeatChoices,
  repeatKey,
} from "./format";

const NOW = new Date("2026-12-20T00:00:00Z");

const timed: EventWhen = {
  allDay: false,
  startDate: "",
  endDate: "",
  startsAt: "2026-12-19T12:00:00.000Z",
  endsAt: "2026-12-19T14:30:00.000Z",
  tz: "Asia/Bangkok",
};

describe("formatEventWhen", () => {
  it("writes a timed event in the viewer's zone, with no note when the zones match", () => {
    expect(formatEventWhen(timed, "Asia/Bangkok", NOW)).toEqual({
      date: "Sat, Dec 19",
      time: "19:00–21:30",
      zoneNote: null,
    });
  });

  it("moves the clock to another zone and says what it was where the event is", () => {
    expect(formatEventWhen(timed, "Europe/London", NOW)).toEqual({
      date: "Sat, Dec 19",
      time: "12:00–14:30",
      zoneNote: "19:00 Bangkok",
    });
  });

  it("shows both days for an event across midnight", () => {
    const late = {
      ...timed,
      startsAt: "2026-12-19T16:00:00.000Z",
      endsAt: "2026-12-19T19:00:00.000Z",
    };
    expect(formatEventWhen(late, "Asia/Bangkok", NOW)).toMatchObject({
      date: "Sat, Dec 19 – Sun, Dec 20",
      time: "23:00 – 02:00",
    });
  });

  it("writes the year only for a day outside this year", () => {
    expect(formatEventWhen(timed, "Asia/Bangkok", new Date("2027-06-01T00:00:00Z")).date).toBe(
      "Sat, Dec 19, 2026",
    );
  });

  it("does not move an all-day event with the zone", () => {
    const allDay: EventWhen = {
      allDay: true,
      startDate: "2026-12-19",
      endDate: "2026-12-21",
      startsAt: null,
      endsAt: null,
      tz: null,
    };
    for (const zone of ["Asia/Bangkok", "Pacific/Honolulu"]) {
      expect(formatEventWhen(allDay, zone, NOW)).toEqual({
        date: "Sat, Dec 19 – Mon, Dec 21",
        time: null,
        zoneNote: null,
      });
    }
  });
});

describe("formatPlainDay", () => {
  it("leaves the year out for the current year", () => {
    expect(formatPlainDay("2026-12-19", "2026-12-20")).toBe("Sat, Dec 19");
    expect(formatPlainDay("2027-03-05", "2026-12-20")).toBe("Fri, Mar 5, 2027");
  });
});

describe("repeatChoices", () => {
  const find = (date: string, key: string) => repeatChoices(date).find((c) => c.key === key)!;

  it("words each repeat for the start day, as the design does", () => {
    expect(find("2026-12-19", "weekly:1")).toMatchObject({
      label: "Every week",
      hint: "on Saturdays",
    });
    expect(find("2026-12-19", "weekly:2")).toMatchObject({ label: "Every 2 weeks", interval: 2 });
    expect(find("2026-12-19", "monthly:1").hint).toBe("on the 19th");
    expect(find("2026-12-19", "yearly:1").hint).toBe("on Dec 19");
    expect(find("2026-12-19", "none")).toMatchObject({ frequency: null });
  });

  it("uses the right ordinal suffix", () => {
    const monthly = (date: string) => find(date, "monthly:1").hint;
    expect(monthly("2026-12-01")).toBe("on the 1st");
    expect(monthly("2026-12-02")).toBe("on the 2nd");
    expect(monthly("2026-12-03")).toBe("on the 3rd");
    expect(monthly("2026-12-11")).toBe("on the 11th");
    expect(monthly("2026-12-22")).toBe("on the 22nd");
  });

  it("makes one key out of a frequency and an interval", () => {
    expect(repeatKey("weekly", 2)).toBe("weekly:2");
    expect(repeatKey("", 1)).toBe("none");
  });
});
