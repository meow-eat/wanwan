import { eq, sql } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { config } from "@/config";
import { getDb } from "@/db/client";
import { categories, categorySeeds, events, wishes } from "@/db/schema";
import { scoped } from "@/db/scope";
import { deleteGroup, leaveGroup } from "@/features/groups/server/service";
import { clearCrew, days, makeUser, MARCH_1, seedCrew } from "@/test/groups";
import { owner } from "@/test/owner-db";

import { defaultCategories } from "../defaults";
import {
  createCategory,
  deleteCategory,
  getCategory,
  listCategories,
  reorderCategories,
  updateCategory,
} from "./service";

const db = getDb();
const NOW = MARCH_1;

let pim: string;
let nook: string;
let mew: string;
let crew: string;

beforeEach(async () => {
  ({ pim, nook, mew, crew } = await seedCrew());
});

afterAll(clearCrew);

const mine = (userId: string) => listCategories(db, userId, undefined, NOW);
const ofGroup = (userId: string, groupId: string) => listCategories(db, userId, groupId, NOW);
const names = (list: { categories: { name: string }[] }) => list.categories.map((c) => c.name);

const add = (userId: string, name: string, groupId?: string) =>
  createCategory(db, userId, { name, color: "eat", groupId }, NOW);

const rename = (userId: string, id: string, name: string, updatedAt: Date) =>
  updateCategory(db, userId, id, { name, updatedAt }, NOW);

describe("default categories", () => {
  it("gives a new person the five defaults in order", async () => {
    const list = await mine(pim);
    expect(names(list)).toEqual(defaultCategories.map((c) => c.name));
    expect(list.categories.map((c) => c.color)).toEqual(defaultCategories.map((c) => c.color));
    expect(list.canEdit).toBe(true);
  });

  it("creates them once, even when two first visits happen together", async () => {
    await Promise.all([mine(pim), mine(pim), ofGroup(pim, crew), ofGroup(nook, crew)]);
    expect(names(await mine(pim))).toHaveLength(5);
    expect(names(await ofGroup(pim, crew))).toHaveLength(5);
  });

  it("does not bring them back after they are all deleted", async () => {
    for (const category of (await mine(pim)).categories) {
      await deleteCategory(db, pim, category.id, NOW);
    }
    expect((await mine(pim)).categories).toEqual([]);
  });

  it("gives a group its own five, and a member who is not the owner reads them", async () => {
    const list = await ofGroup(nook, crew);
    expect(names(list)).toHaveLength(5);
    expect(list.canEdit).toBe(false);
  });
});

describe("limit and delete", () => {
  it("refuses the 21st category", async () => {
    await mine(pim);
    const room = config.category.maxPerOwner - 5;
    for (let n = 0; n < room; n++) await add(pim, `Extra ${n}`);
    await expect(add(pim, "One too many")).rejects.toMatchObject({ code: "CATEGORY_LIMIT" });
  });

  it("holds the limit when two adds arrive together", async () => {
    await mine(pim);
    for (let n = 0; n < config.category.maxPerOwner - 6; n++) await add(pim, `Extra ${n}`);
    const results = await Promise.allSettled([add(pim, "A"), add(pim, "B")]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await mine(pim)).categories).toHaveLength(config.category.maxPerOwner);
  });

  it("leaves an event with no category when its category is deleted", async () => {
    const eat = (await mine(pim)).categories[0]!;
    const [event] = await owner.db
      .insert(events)
      .values({
        ownerId: pim,
        title: "Ramen",
        allDay: true,
        startDate: "2027-03-02",
        endDate: "2027-03-02",
        categoryId: eat.id,
      })
      .returning({ id: events.id });
    expect((await mine(pim)).categories[0]!.eventCount).toBe(1);

    await deleteCategory(db, pim, eat.id, NOW);

    const [after] = await owner.db.select().from(events).where(eq(events.id, event!.id));
    expect(after).toMatchObject({ title: "Ramen", categoryId: null });
  });

  it("does not count a Hidden event of someone else", async () => {
    const eat = (await ofGroup(pim, crew)).categories[0]!;
    const base = { title: "x", allDay: true, startDate: "2027-03-02", endDate: "2027-03-02" };
    await owner.db.insert(events).values([
      { ...base, ownerId: nook, groupId: crew, categoryId: eat.id },
      { ...base, ownerId: nook, groupId: crew, categoryId: eat.id, hidden: true },
      { ...base, ownerId: pim, groupId: crew, categoryId: eat.id, hidden: true },
      { ...base, ownerId: nook, groupId: crew, categoryId: eat.id, deletedAt: NOW },
    ]);
    expect((await ofGroup(pim, crew)).categories[0]!.eventCount).toBe(2);
    expect((await ofGroup(mew, crew)).categories[0]!.eventCount).toBe(1);
  });
});

describe("how many wishes use a category", () => {
  it("counts a partner's shared and Together wishes but not their private one", async () => {
    const duo = await makeDuo(pim, nook);
    const eat = (await ofGroup(pim, duo)).categories[0]!;
    const base = { groupId: duo, categoryId: eat.id, createdBy: nook, updatedBy: nook };
    await owner.db.insert(wishes).values([
      { ...base, ownerId: nook, title: "private", list: "personal", visibility: "private" },
      { ...base, ownerId: nook, title: "shared", list: "personal", visibility: "shared" },
      { ...base, ownerId: nook, title: "together", list: "together" },
      { ...base, ownerId: nook, title: "gone", list: "together", deletedAt: NOW },
    ]);
    expect((await ofGroup(pim, duo)).categories[0]!.wishCount).toBe(2);
    expect((await ofGroup(nook, duo)).categories[0]!.wishCount).toBe(3);
  });

  it("counts a solo wish only for its owner", async () => {
    const eat = (await mine(pim)).categories[0]!;
    await owner.db.insert(wishes).values({
      ownerId: pim,
      title: "Solo",
      categoryId: eat.id,
      createdBy: pim,
      updatedBy: pim,
    });
    expect((await mine(pim)).categories[0]!.wishCount).toBe(1);
  });
});

describe("one category by id", () => {
  it("gives the owner their category with its group, and others a 404", async () => {
    const eat = (await ofGroup(pim, crew)).categories[0]!;
    const asOwner = await getCategory(db, pim, eat.id, NOW);
    expect(asOwner).toMatchObject({ groupId: crew, canEdit: true });
    const asMember = await getCategory(db, nook, eat.id, NOW);
    expect(asMember.canEdit).toBe(false);
    const stranger = await makeUser("stranger2");
    await expect(getCategory(db, stranger, eat.id, NOW)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(getCategory(db, pim, "nope", NOW)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("a person's own categories", () => {
  it("renames and recolours", async () => {
    const eat = (await mine(pim)).categories[0]!;
    const saved = await updateCategory(
      db,
      pim,
      eat.id,
      { name: "Food", color: "movie", updatedAt: eat.updatedAt },
      days(NOW, 1),
    );
    expect(saved).toMatchObject({ name: "Food", color: "movie" });
  });

  it("is private: someone else gets a 404 to read, change or delete", async () => {
    const eat = (await mine(pim)).categories[0]!;
    // Mew only ever lists their own, which holds Mew's defaults and nothing of Pim's.
    expect((await mine(mew)).categories.map((c) => c.id)).not.toContain(eat.id);
    await expect(rename(mew, eat.id, "Mine now", eat.updatedAt)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(deleteCategory(db, mew, eat.id, NOW)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    expect((await mine(pim)).categories[0]!.name).toBe("Eat");
  });

  it("answers 404 for an id that is not a uuid", async () => {
    await expect(deleteCategory(db, pim, "nope", NOW)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("refuses a stale edit with a conflict", async () => {
    const eat = (await mine(pim)).categories[0]!;
    await rename(pim, eat.id, "First", eat.updatedAt);
    await expect(rename(pim, eat.id, "Second", eat.updatedAt)).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });
});

describe("order", () => {
  it("saves a new order and keeps a pending rename valid", async () => {
    const list = (await mine(pim)).categories;
    const reversed = list.map((c) => c.id).reverse();
    await reorderCategories(db, pim, { ids: reversed }, NOW);
    expect((await mine(pim)).categories.map((c) => c.id)).toEqual(reversed);
    await expect(rename(pim, list[0]!.id, "Still fine", list[0]!.updatedAt)).resolves.toBeTruthy();
  });

  it("puts a new category last", async () => {
    await mine(pim);
    await add(pim, "Concerts");
    expect(names(await mine(pim)).at(-1)).toBe("Concerts");
  });

  it("refuses a list that is missing one, has a stranger or repeats one", async () => {
    const ids = (await mine(pim)).categories.map((c) => c.id);
    const strangers = (await mine(mew)).categories.map((c) => c.id);
    for (const bad of [
      ids.slice(1),
      [...ids.slice(1), strangers[0]!],
      [...ids.slice(1), ids[1]!],
    ]) {
      await expect(reorderCategories(db, pim, { ids: bad }, NOW)).rejects.toMatchObject({
        code: "CONFLICT",
      });
    }
  });
});

describe("a group's categories", () => {
  it("lets the owner add, rename, reorder and delete", async () => {
    const list = await ofGroup(pim, crew);
    expect(list.canEdit).toBe(true);
    const created = await add(pim, "Karaoke", crew);
    await rename(pim, created.id, "Karaoke night", created.updatedAt);
    const ids = (await ofGroup(pim, crew)).categories.map((c) => c.id);
    await reorderCategories(db, pim, { groupId: crew, ids: ids.reverse() }, NOW);
    await deleteCategory(db, pim, created.id, NOW);
    expect(names(await ofGroup(pim, crew))).toHaveLength(5);
  });

  it("refuses another member with 403 on every change", async () => {
    const eat = (await ofGroup(nook, crew)).categories[0]!;
    const ids = (await ofGroup(nook, crew)).categories.map((c) => c.id);
    await expect(add(nook, "Mine", crew)).rejects.toMatchObject({ code: "NOT_OWNER" });
    await expect(rename(nook, eat.id, "Mine", eat.updatedAt)).rejects.toMatchObject({
      code: "NOT_OWNER",
    });
    await expect(deleteCategory(db, nook, eat.id, NOW)).rejects.toMatchObject({
      code: "NOT_OWNER",
    });
    await expect(reorderCategories(db, nook, { groupId: crew, ids }, NOW)).rejects.toMatchObject({
      code: "NOT_OWNER",
    });
  });

  it("hides them from a non-member with a 404", async () => {
    const stranger = await makeUser("stranger");
    const eat = (await ofGroup(pim, crew)).categories[0]!;
    await expect(ofGroup(stranger, crew)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(add(stranger, "x", crew)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(rename(stranger, eat.id, "x", eat.updatedAt)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(deleteCategory(db, stranger, eat.id, NOW)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("closes them to a member who left", async () => {
    const eat = (await ofGroup(mew, crew)).categories[0]!;
    await leaveGroup(db, mew, crew, days(NOW, 1));
    await expect(ofGroup(mew, crew)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(deleteCategory(db, mew, eat.id, NOW)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("is read-only once the group is deleted", async () => {
    const eat = (await ofGroup(pim, crew)).categories[0]!;
    await deleteGroup(db, pim, crew, days(NOW, 1));
    const later = days(NOW, 5);
    const list = await listCategories(db, nook, crew, later);
    expect(list).toMatchObject({ canEdit: false });
    expect(list.categories).toHaveLength(5);
    await expect(add(pim, "x", crew)).rejects.toMatchObject({ code: "GROUP_ARCHIVED" });
    await expect(rename(pim, eat.id, "x", eat.updatedAt)).rejects.toMatchObject({
      code: "GROUP_ARCHIVED",
    });
  });

  it("lets either person of a duo change its categories", async () => {
    const duo = await makeDuo(pim, nook);
    expect((await ofGroup(nook, duo)).canEdit).toBe(true);
    await expect(add(nook, "Date night", duo)).resolves.toMatchObject({ name: "Date night" });
    await expect(add(pim, "Trips", duo)).resolves.toMatchObject({ name: "Trips" });
  });
});

describe("one owner only", () => {
  it("rejects a category with both an owner person and a group, or with neither", async () => {
    const both = { userId: pim, groupId: crew, name: "x", color: "eat" as const };
    const neither = { name: "x", color: "eat" as const };
    for (const values of [both, neither]) {
      await expect(owner.db.insert(categories).values(values)).rejects.toMatchObject({
        cause: { message: expect.stringMatching(/categories_one_owner/) },
      });
    }
  });
});

describe("the seeding function", () => {
  const call = (names: string[], colors: string[]) =>
    scoped(
      db,
      pim,
      (tx) =>
        tx.execute(sql`select app_seed_categories(null, ${names}::text[], ${colors}::text[])`),
      NOW,
    );

  it("refuses lists of different length, too long, blank names and unknown colours", async () => {
    await expect(call(["A", "B"], ["eat"])).rejects.toThrow();
    await expect(call(Array(21).fill("A"), Array(21).fill("eat"))).rejects.toThrow();
    await expect(call([" "], ["eat"])).rejects.toThrow();
    await expect(call(["A"], ["pink"])).rejects.toThrow();
    expect(await owner.db.select().from(categories)).toEqual([]);
  });
});

describe("row level security", () => {
  const refused = { cause: { message: expect.stringMatching(/row-level security/) } };

  it("stops a member who is not the owner writing, even by a raw query", async () => {
    await ofGroup(pim, crew);
    await expect(
      scoped(
        db,
        nook,
        (tx) => tx.insert(categories).values({ groupId: crew, name: "Sneaky", color: "eat" }),
        NOW,
      ),
    ).rejects.toMatchObject(refused);
    const rows = await scoped(
      db,
      nook,
      (tx) => tx.update(categories).set({ name: "Sneaky" }).returning(),
      NOW,
    );
    expect(rows.filter((row) => row.groupId === crew)).toEqual([]);
  });

  it("shows another person's categories to nobody", async () => {
    await mine(pim);
    const seen = await scoped(db, mew, (tx) => tx.select().from(categories), NOW);
    expect(seen.every((row) => row.userId !== pim)).toBe(true);
  });

  it("keeps the seed markers out of the app's reach", async () => {
    await mine(pim);
    expect(await scoped(db, pim, (tx) => tx.select().from(categorySeeds), NOW)).toEqual([]);
  });
});

async function makeDuo(first: string, second: string) {
  const { groups, groupMembers } = await import("@/db/schema");
  const [group] = await owner.db
    .insert(groups)
    .values({ kind: "duo", name: "Duo", ownerId: first })
    .returning({ id: groups.id });
  await owner.db.insert(groupMembers).values([
    { groupId: group!.id, userId: first, role: "owner" },
    { groupId: group!.id, userId: second },
  ]);
  return group!.id;
}
