import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { config } from "@/config";
import { getDb } from "@/db/client";
import {
  clearCrew,
  currentOwners,
  days,
  groupRow,
  makeGroup,
  makeUser,
  MARCH_1,
  memberRows,
  seedCrew,
} from "@/test/groups";

import {
  deleteGroup,
  getGroup,
  leaveGroup,
  listArchivedGroups,
  listGroups,
  restoreGroup,
} from "./service";

const db = getDb();

let pim: string;
let nook: string;
let mew: string;
let crew: string;

beforeEach(async () => {
  ({ pim, nook, mew, crew } = await seedCrew());
});

afterAll(clearCrew);

describe("leaving a group", () => {
  it("lets a member go while the others keep the group", async () => {
    await expect(leaveGroup(db, nook, crew, MARCH_1)).resolves.toEqual({ archived: false });
    expect((await listGroups(db, nook, MARCH_1)).groups).toEqual([]);
    await expect(getGroup(db, nook, crew, MARCH_1)).rejects.toMatchObject({ code: "NOT_FOUND" });
    const seen = await getGroup(db, mew, crew, MARCH_1);
    expect(seen.members.map((m) => m.userId)).toEqual([pim, mew]);
    expect((await groupRow(crew)).status).toBe("active");
  });

  it("hands the group to the longest-standing member when the owner leaves", async () => {
    await leaveGroup(db, pim, crew, MARCH_1);
    expect((await groupRow(crew)).ownerId).toBe(nook);
    expect((await currentOwners(crew)).map((m) => m.userId)).toEqual([nook]);
    expect((await getGroup(db, nook, crew, MARCH_1)).role).toBe("owner");
    expect((await getGroup(db, mew, crew, MARCH_1)).role).toBe("member");
  });

  it("archives the group when the last member leaves", async () => {
    await leaveGroup(db, nook, crew, MARCH_1);
    await leaveGroup(db, mew, crew, MARCH_1);
    await expect(leaveGroup(db, pim, crew, MARCH_1)).resolves.toEqual({ archived: true });
    expect(await groupRow(crew)).toMatchObject({
      status: "archived",
      archivedAt: MARCH_1,
      purgeAfter: days(MARCH_1, config.group.archiveDays),
    });
    // The last one out can still bring it back.
    await expect(restoreGroup(db, pim, crew, days(MARCH_1, 1))).resolves.toMatchObject({
      skipped: 0,
    });
  });

  it("refuses someone who is not in the group", async () => {
    const stranger = await makeUser("stranger");
    await expect(leaveGroup(db, stranger, crew, MARCH_1)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await leaveGroup(db, nook, crew, MARCH_1);
    await expect(leaveGroup(db, nook, crew, MARCH_1)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("keeps exactly one owner when the owner and the next member leave together", async () => {
    for (let round = 0; round < 5; round++) {
      const trio = await makeGroup(`Round ${round}`, [pim, nook, mew]);
      await Promise.all([leaveGroup(db, pim, trio, MARCH_1), leaveGroup(db, nook, trio, MARCH_1)]);
      expect((await groupRow(trio)).ownerId).toBe(mew);
      expect((await currentOwners(trio)).map((m) => m.userId)).toEqual([mew]);
      expect((await memberRows(trio)).filter((m) => !m.leftAt).map((m) => m.userId)).toEqual([mew]);
    }
  });
});

describe("when everyone leaves in the same instant", () => {
  // The rule used to be left_at = archived_at, which cannot tell these two apart.
  it("keeps the earlier leavers out of the archive and out of a restore", async () => {
    await leaveGroup(db, nook, crew, MARCH_1);
    await leaveGroup(db, mew, crew, MARCH_1);
    await leaveGroup(db, pim, crew, MARCH_1);
    for (const userId of [nook, mew]) {
      await expect(getGroup(db, userId, crew, MARCH_1)).rejects.toMatchObject({
        code: "NOT_FOUND",
      });
      expect(await listArchivedGroups(db, userId, MARCH_1)).toEqual([]);
    }
    const { group } = await restoreGroup(db, pim, crew, days(MARCH_1, 1));
    expect(group.members.map((m) => m.userId)).toEqual([pim]);
  });

  it("starts clean when a restored group is archived again", async () => {
    await deleteGroup(db, pim, crew, MARCH_1);
    await restoreGroup(db, pim, crew, days(MARCH_1, 1));
    await leaveGroup(db, nook, crew, days(MARCH_1, 2));
    await deleteGroup(db, pim, crew, days(MARCH_1, 2));
    const flagged = (await memberRows(crew)).filter((m) => m.leftWithGroup).map((m) => m.userId);
    expect(flagged.sort()).toEqual([pim, mew].sort());
  });
});
