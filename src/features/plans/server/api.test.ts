import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { POST as applyRoute } from "@/app/api/plans/[id]/apply/route";
import { POST as previewRoute } from "@/app/api/plans/[id]/preview/route";
import { DELETE, GET as getRoute, PATCH } from "@/app/api/plans/[id]/route";
import { GET as listRoute, POST as createRoute } from "@/app/api/plans/route";
import { type Account, jsonRequest, signUp } from "@/test/accounts";
import { clearCrew } from "@/test/groups";

let pim: Account;

beforeEach(async () => {
  await clearCrew();
  pim = await signUp("pim");
});

afterAll(clearCrew);

const at = (id: string) => ({ params: Promise.resolve({ id }) });
const body = {
  title: "Study plan",
  startDate: "2090-01-01",
  endDate: "2090-01-07",
  tasks: [{ title: "Read", mode: "daily" }],
};
const create = (cookie: string, over: object = {}) =>
  createRoute(jsonRequest("POST", cookie, { ...body, ...over }));
const remove = (id: string, query: string) => {
  const request = jsonRequest("DELETE", pim.cookie);
  return DELETE(new Request(`${request.url}${query}`, request), at(id));
};

describe("plans API", () => {
  it("creates, lists, previews, applies, edits and deletes", async () => {
    const created = await create(pim.cookie);
    expect(created.status).toBe(201);
    const { plan } = await created.json();

    const listed = await (await listRoute(jsonRequest("GET", pim.cookie))).json();
    expect(listed.plans).toMatchObject([{ id: plan.id, notApplied: true }]);

    const preview = await previewRoute(jsonRequest("POST", pim.cookie), at(plan.id));
    expect(await preview.json()).toMatchObject({ summary: { create: 7 } });
    const apply = await applyRoute(jsonRequest("POST", pim.cookie), at(plan.id));
    expect(await apply.json()).toMatchObject({ summary: { create: 7 } });

    const patch = { title: "Exam", updatedAt: plan.updatedAt };
    const edited = await PATCH(jsonRequest("PATCH", pim.cookie, patch), at(plan.id));
    expect(await edited.json()).toMatchObject({ plan: { title: "Exam" } });

    expect((await remove(plan.id, "")).status).toBe(400);
    expect((await remove(plan.id, "?keep_todos=false")).status).toBe(200);
    expect((await getRoute(jsonRequest("GET", pim.cookie), at(plan.id))).status).toBe(404);
  });

  it("refuses a visitor, a bad body and another person", async () => {
    expect((await create("")).status).toBe(401);
    expect((await create(pim.cookie, { title: "" })).status).toBe(400);
    const { plan } = await (await create(pim.cookie)).json();
    const mew = await signUp("mew");
    expect((await getRoute(jsonRequest("GET", mew.cookie), at(plan.id))).status).toBe(404);
  });
});
