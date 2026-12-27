import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { DELETE } from "@/app/api/comments/[id]/route";
import { GET, POST } from "@/app/api/events/[id]/comments/route";
import { config } from "@/config";
import { getDb } from "@/db/client";
import { createEventSchema } from "@/features/events/schema";
import { createEvent } from "@/features/events/server/service";
import { type Account, jsonRequest, signUp } from "@/test/accounts";
import { clearCrew, makeGroup } from "@/test/groups";
import { viewerOf } from "@/test/helpers";

let pim: Account;
let eventId: string;
let crew: string;

beforeEach(async () => {
  await clearCrew();
  pim = await signUp("pim");
  crew = await makeGroup("Weekend crew", [pim.id]);
  const input = createEventSchema.parse({
    title: "Hotpot",
    groupId: crew,
    startDate: "2090-01-01",
  });
  eventId = (await createEvent(getDb(), viewerOf(pim.id), input, new Date())).id;
});

afterAll(clearCrew);

const at = (id: string) => ({ params: Promise.resolve({ id }) });
const post = (cookie: string, body: string) =>
  POST(jsonRequest("POST", cookie, { body, groupId: crew }), at(eventId));

describe("comments API", () => {
  it("adds, lists and deletes", async () => {
    const added = await post(pim.cookie, "  สวัสดี  ");
    expect(added.status).toBe(201);
    const list = await GET(jsonRequest("GET", pim.cookie), at(eventId));
    const { comments } = (await list.json()) as { comments: { id: string; body: string }[] };
    expect(comments).toMatchObject([{ body: "สวัสดี" }]);
    const gone = await DELETE(jsonRequest("DELETE", pim.cookie), at(comments[0]!.id));
    expect(gone.status).toBe(200);
  });

  it("takes up to the limit, counted in characters, and refuses empty or longer", async () => {
    const { bodyMax } = config.comment;
    expect((await post(pim.cookie, "😀".repeat(bodyMax))).status).toBe(201);
    expect((await post(pim.cookie, "a".repeat(bodyMax + 1))).status).toBe(400);
    expect((await post(pim.cookie, "   ")).status).toBe(400);
  });

  it("refuses a visitor, another origin and an outsider", async () => {
    expect((await post("", "hi")).status).toBe(401);
    const foreign = jsonRequest("POST", pim.cookie, { body: "hi", groupId: crew });
    foreign.headers.set("origin", "https://elsewhere.test");
    expect((await POST(foreign, at(eventId))).status).toBe(403);
    expect((await post((await signUp("mew")).cookie, "hi")).status).toBe(404);
  });
});
