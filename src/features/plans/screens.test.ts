import { describe, expect, it } from "vitest";

import { comingUp, lastDays, nextDays, todayTitles } from "./components/detail-days";
import { draftOf, planPayload, taskPayload } from "./components/draft";
import {
  estimateTodos,
  percentOf,
  planDaysText,
  plannedDayCount,
  taskRepeatText,
  weekdaysText,
} from "./format";
import type { PlanDetailView } from "./server/view";

/** Monday 1 to Sunday 14 March 2027. */
const range = { startDate: "2027-03-01", endDate: "2027-03-14" };
const task = { mode: "weekdays" as const, weekdays: [1, 3], dates: null };

describe("how the screens word days", () => {
  it("names a run, a list and a full week", () => {
    expect(weekdaysText([1, 2, 3, 4, 5])).toBe("Mon–Fri");
    expect(weekdaysText([6, 1, 3])).toBe("Mon, Wed, Sat");
    expect(weekdaysText([1, 2])).toBe("Mon, Tue");
    expect(weekdaysText([1, 2, 3, 4, 5, 6, 7])).toBe("Daily");
  });

  it("words each way a task repeats", () => {
    expect(taskRepeatText({ ...task, mode: "daily" })).toBe("Every day");
    expect(taskRepeatText(task)).toBe("Mon, Wed");
    const dates = { mode: "dates" as const, weekdays: null, dates: ["2027-03-09", "2027-03-02"] };
    expect(taskRepeatText(dates)).toBe("Mar 2, Mar 9");
  });

  it("takes a plan's days from its own weekdays or from its tasks", () => {
    const same = { mode: "same" as const, dayWeekdays: [1], tasks: [task] };
    expect(planDaysText(same)).toBe("Mon, Wed");
    expect(planDaysText({ ...same, tasks: [] })).toBe("Daily");
    expect(planDaysText({ ...same, mode: "day_by_day" })).toBe("Mon");
  });

  it("rounds progress and never divides by zero", () => {
    expect(percentOf({ done: 13, total: 74 })).toBe(18);
    expect(percentOf({ done: 0, total: 0 })).toBe(0);
  });
});

describe("counting before Apply", () => {
  const plan = { ...range, mode: "day_by_day" as const, dayWeekdays: [1, 2], tasks: [task] };

  it("estimates the tasks plus the written days on picked weekdays", () => {
    // Tasks: Mon and Wed twice. Days: Monday counts, Thursday is not picked.
    expect(estimateTodos({ ...plan, filledDays: ["2027-03-01", "2027-03-04"] })).toBe(5);
    expect(estimateTodos({ ...plan, endDate: "2027-02-01", filledDays: [] })).toBe(0);
  });

  it("counts a day once however many things are on it", () => {
    const days = [{ date: "2027-03-01" }, { date: "2027-03-02" }];
    expect(plannedDayCount({ ...plan, days })).toBe(5);
    expect(plannedDayCount({ ...plan, mode: "same", days })).toBe(4);
  });
});

const todo = (date: string, title: string, source: "task" | "day" = "task") => ({
  id: `${date}${title}`,
  date,
  title,
  source,
  done: false,
});

const detail: PlanDetailView = {
  id: "p",
  title: "Study",
  ...range,
  mode: "day_by_day",
  dayWeekdays: [1, 2, 3],
  status: "active",
  updatedAt: "2027-03-01T00:00:00.000Z",
  tasks: [{ id: "t", title: "Vocab", detail: null, ...task }],
  progress: { done: 0, total: 3 },
  notApplied: false,
  today: "2027-03-01",
  days: [],
  todos: [
    todo("2027-03-01", "Vocab"),
    todo("2027-03-01", "Read ch. 1", "day"),
    todo("2027-03-03", "Vocab"),
  ],
  next: [{ date: "2027-03-08", items: [{ title: "Vocab", removed: false }] }],
  editedByHand: 0,
  upcoming: 3,
};

describe("the days a plan page lists", () => {
  it("leads today with the day's own text", () => {
    expect(todayTitles(detail)).toEqual(["Read ch. 1", "Vocab"]);
  });

  it("shows a day with no text yet as not planned", () => {
    expect(comingUp(detail).slice(0, 2)).toEqual([
      { date: "2027-03-02", text: "Not planned yet" },
      { date: "2027-03-03", text: "Vocab" },
    ]);
  });

  it("lists the last days and what Apply would give", () => {
    expect(lastDays(detail).map((line) => line.date)).toEqual(["2027-03-01", "2027-03-03"]);
    expect(nextDays(detail)).toEqual([{ date: "2027-03-08", text: "Vocab" }]);
  });
});

describe("the editor's draft", () => {
  it("starts empty, running four weeks from today", () => {
    expect(draftOf(undefined, "2027-03-01")).toMatchObject({
      title: "",
      startDate: "2027-03-01",
      endDate: "2027-03-28",
      tasks: [],
    });
  });

  it("sends back a saved plan, with only what each task's repeat uses", () => {
    const payload = planPayload(draftOf(detail, detail.today));
    expect(payload.tasks[0]).toEqual({
      id: "t",
      title: "Vocab",
      detail: null,
      mode: "weekdays",
      weekdays: [1, 3],
      dates: null,
    });
    const dated = { ...draftOf(detail, detail.today).tasks[0]!, mode: "dates" as const };
    expect(taskPayload({ ...dated, detail: "  x " })).toMatchObject({
      detail: "x",
      weekdays: null,
      dates: [],
    });
  });
});
