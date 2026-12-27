import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { PATCH } from "@/app/api/events/[id]/route";
import { POST } from "@/app/api/events/route";
import { POST as PICK } from "@/app/api/polls/[id]/pick/route";
import { PUT } from "@/app/api/polls/[id]/votes/route";
import { type Account, jsonRequest, signUp } from "@/test/accounts";
import { clearCrew, makeGroup } from "@/test/groups";

let pim: Account;
let crew: string;

beforeEach(async () => {
  await clearCrew();
  pim = await signUp("pim");
  crew = await makeGroup("Weekend crew", [pim.id]);
});

afterAll(clearCrew);

const create = (cookie: string, over: object = {}) =>
  POST(
    jsonRequest("POST", cookie, {
      title: "Party",
      groupId: crew,
      pollOptions: [{ startDate: "2090-01-01" }, { startDate: "2090-01-02" }],
      ...over,
    }),
  );

describe("date vote API", () => {
  it("starts a vote and changes its words on the event routes", async () => {
    const response = await create(pim.cookie);
    expect(response.status).toBe(201);
    const { event } = await response.json();
    expect(event).toMatchObject({ status: "polling" });
    const edited = await PATCH(
      jsonRequest("PATCH", pim.cookie, {
        polling: true,
        title: "Big party",
        updatedAt: event.updatedAt,
      }),
      { params: Promise.resolve({ id: event.id }) },
    );
    expect(edited.status).toBe(200);
  });

  it("names the field at fault, and refuses a visitor", async () => {
    const response = await create(pim.cookie, { pollOptions: [] });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      error: { fields: { pollOptions: "pollTooFew" } },
    });
    expect((await create("")).status).toBe(401);
  });

  it("takes votes and a pick, and names what is wrong", async () => {
    const { event } = await (await create(pim.cookie)).json();
    const params = { params: Promise.resolve({ id: event.id }) };
    const optionId = event.options[0].id;
    const voted = await PUT(jsonRequest("PUT", pim.cookie, { optionIds: [optionId] }), params);
    expect(voted.status).toBe(200);
    expect((await voted.json()).board.options[0].freeIds).toEqual([pim.id]);
    expect((await PUT(jsonRequest("PUT", pim.cookie, {}), params)).status).toBe(400);
    expect((await PICK(jsonRequest("POST", "", { optionId }), params)).status).toBe(401);
    const picked = await PICK(jsonRequest("POST", pim.cookie, { optionId }), params);
    expect(await picked.json()).toMatchObject({ event: { startDate: "2090-01-01" } });
    const late = await PUT(jsonRequest("PUT", pim.cookie, { optionIds: [] }), params);
    expect(late.status).toBe(409);
  });
});
