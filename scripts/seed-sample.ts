/**
 * Sample calendar data for the two demo users, so every screen of Milestone 3 has something on it.
 * It goes through the services, so the seed obeys the same rules as the app. Days are counted from
 * the day the seed runs.
 */
import type { Db } from "../src/db/client";
import { addDays } from "../src/domain/days";
import {
  addPlainDays,
  daysInMonth,
  formatPlainDate,
  type PlainDate,
  plainDateParts,
} from "../src/domain/plain-date";
import { plainDateIn } from "../src/domain/zoned-time";
import { listCategories } from "../src/features/categories/server/service";
import { getMyPerson, startDuo } from "../src/features/duo/server/service";
import { createEventSchema } from "../src/features/events/schema";
import { createEvent, type Viewer } from "../src/features/events/server/service";
import { createGroupSchema } from "../src/features/groups/schema";
import { createGroup } from "../src/features/groups/server/service";
import { createInvite, joinGroup } from "../src/features/invites/server/service";
import { createPlanSchema } from "../src/features/plans/schema";
import { applyPlan } from "../src/features/plans/server/apply";
import { createPlan } from "../src/features/plans/server/service";
import { createSpecialDaySchema } from "../src/features/special-days/schema";
import { createSpecialDay, listSpecialDays } from "../src/features/special-days/server/service";
import { createTodoSchema } from "../src/features/todos/schema";
import { createTodo, updateTodo } from "../src/features/todos/server/service";

type Seed = { db: Db; now: Date; demo: Viewer; nook: Viewer; day: (offset: number) => PlainDate };

async function invite({ db, now }: Seed, from: Viewer, to: Viewer, groupId: string) {
  const deps = { db, clock: { now: () => now } };
  const { url } = await createInvite(deps, from.id, groupId, { expiresInDays: 7 });
  await joinGroup(deps, to.id, url.split("/").at(-1)!, "127.0.0.1");
}

async function seedGroups(seed: Seed) {
  const { db, now, demo, nook } = seed;
  const duo = await startDuo(db, demo.id, now);
  await invite(seed, demo, nook, duo.id);
  const input = createGroupSchema.parse({ name: "Weekend crew" });
  const crew = await createGroup(db, demo.id, input, now);
  await invite(seed, demo, nook, crew.id);
  return crew.id;
}

async function seedEvents({ db, now, demo, nook, day }: Seed, crewId: string) {
  const { categories } = await listCategories(db, demo.id, undefined, now);
  const add = (who: Viewer, input: object) =>
    createEvent(db, who, createEventSchema.parse(input), now);
  const timed = (startDate: PlainDate, startTime: string, endTime: string) => ({
    startDate,
    startTime,
    endTime,
  });
  await add(demo, {
    title: "Dentist",
    ...timed(day(0), "10:00", "11:00"),
    categoryId: categories[0]?.id,
    place: "Siam",
  });
  await add(demo, {
    title: "Yoga",
    ...timed(day(1), "18:30", "19:30"),
    repeat: { frequency: "weekly", end: { kind: "never" } },
  });
  await add(demo, { title: "Trip to Chiang Mai", startDate: day(3), endDate: day(5) });
  await add(demo, { title: "Surprise gift", startDate: day(2), hidden: true });
  await add(nook, { title: "ดูหนังกัน", groupId: crewId, ...timed(day(0), "19:00", "21:00") });
}

async function seedTodos({ db, now, demo, day }: Seed) {
  const add = (date: PlainDate, title: string, at = now) =>
    createTodo(db, demo, createTodoSchema.parse({ date, title }), at);
  // Left unfinished two days ago, so Today shows it as carried over.
  await add(day(-2), "Pay the water bill", addDays(now, -2));
  await add(day(0), "ซื้อนม");
  const done = await add(day(0), "Water the plants");
  await updateTodo(db, demo, done.id, { done: true }, now);
  await add(day(1), "Book train tickets");
}

async function seedPlan({ db, now, demo, day }: Seed) {
  const input = createPlanSchema.parse({
    title: "Read one book",
    startDate: day(0),
    endDate: day(27),
    tasks: [{ title: "Read 20 pages", mode: "weekdays", weekdays: [1, 3, 5] }],
  });
  // Applied as of yesterday, because a plan makes to-dos only for days after the one it is applied on.
  const yesterday = addDays(now, -1);
  const plan = await createPlan(db, demo, input, yesterday);
  await applyPlan(db, demo, plan.id, yesterday);
}

/** The same month and day in an earlier year, so the day comes round as planned. */
function yearsBefore(date: PlainDate, years: number) {
  const { year, month, day } = plainDateParts(date);
  const then = year - years;
  return formatPlainDate(then, month, Math.min(day, daysInMonth(then, month)));
}

/** Made last, so finding it means the whole sample was made. */
const LAST_MADE = "Us";

async function seedSpecialDays({ db, now, demo, day }: Seed) {
  const add = (kind: string, name: string, date: PlainDate) => {
    const input = createSpecialDaySchema.parse({ kind, name, date, repeat: "yearly" });
    return createSpecialDay(db, demo.id, input, now);
  };
  await add("birthday", "แม่", yearsBefore(day(0), 30));
  await add("anniversary", LAST_MADE, yearsBefore(day(4), 2));
}

/**
 * Does nothing when the demo user already has a person, which is the first thing it makes. The
 * services each commit on their own, so a run that failed halfway is reported, not repeated.
 */
export async function seedSample(db: Db, demo: Viewer, nook: Viewer, now: Date) {
  if ((await getMyPerson(db, demo.id, now)).state !== "none") {
    const { days } = await listSpecialDays(db, demo.id, now);
    return days.some(({ name }) => name === LAST_MADE) ? "kept" : "partial";
  }
  const today = plainDateIn(now, demo.timezone);
  const seed = { db, now, demo, nook, day: (offset: number) => addPlainDays(today, offset) };
  const crewId = await seedGroups(seed);
  await seedEvents(seed, crewId);
  await seedTodos(seed);
  await seedPlan(seed);
  await seedSpecialDays(seed);
  return "added";
}
