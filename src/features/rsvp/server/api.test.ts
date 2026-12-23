import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { PUT } from "@/app/api/events/[id]/rsvp/route";
import { getDb } from "@/db/client";
import { createEventSchema } from "@/features/events/schema";
import { createEvent } from "@/features/events/server/service";
import { type Account, jsonRequest, signUp } from "@/test/accounts";
import { clearCrew, makeGroup } from "@/test/groups";
import { viewerOf } from "@/test/helpers";

let pim: Account;
let eventId: string;

beforeEach(async () => {
  await clearCrew();
  pim = await signUp("pim");
  const crew = await makeGroup("Weekend crew", [pim.id]);
  const input = createEventSchema.parse({
    title: "Hotpot",
    groupId: crew,
    startDate: "2090-01-01",
  });
  eventId = (await createEvent(getDb(), viewerOf(pim.id), input, new Date())).id;
});

afterAll(clearCrew);

const put = (request: Request) => PUT(request, { params: Promise.resolve({ id: eventId }) });
const answer = (cookie: string, status = "going") => put(jsonRequest("PUT", cookie, { status }));

describe("RSVP API", () => {
  it("saves an answer and returns the card", async () => {
    const response = await answer(pim.cookie);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ rsvp: { mine: "going" } });
  });

  it("refuses a visitor, another origin, a made-up status and an outsider", async () => {
    expect((await answer("")).status).toBe(401);
    expect((await answer(pim.cookie, "perhaps")).status).toBe(400);
    const foreign = jsonRequest("PUT", pim.cookie, { status: "going" });
    foreign.headers.set("origin", "https://elsewhere.test");
    expect((await put(foreign)).status).toBe(403);
    expect((await answer((await signUp("mew")).cookie)).status).toBe(404);
  });
});
