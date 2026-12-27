import { expect, type Page, test } from "@playwright/test";

import { expectAccessible, openSharedEvent } from "./support";

/** All day, so the test does not depend on the hour it runs at. */
async function addDate(page: Page) {
  await page.getByRole("button", { name: "Add a date" }).click();
  const sheet = page.getByRole("dialog", { name: "Add a date" });
  await sheet.getByRole("button", { name: "All day" }).click();
  await sheet.getByRole("button", { name: "Add", exact: true }).click();
  await expect(sheet).toHaveCount(0);
}

/** The first offered date gets an event of the friend's own, so they are Busy on it. */
async function makeBusy(friend: Page, eventPath: string) {
  const voteUrl = new URL(`/api${eventPath}`, friend.url());
  const { event } = await (await friend.request.get(voteUrl.href)).json();
  const made = await friend.request.post(new URL("/api/events", friend.url()).href, {
    headers: { origin: voteUrl.origin },
    data: { title: "Secret dinner", startDate: event.options[0].startDate },
  });
  expect(made.status()).toBe(201);
}

/** Answers the next call to `path` with an error, as the server would. */
async function failOnce(page: Page, path: string, status: number, error: object) {
  await page.route(path, (route) => route.fulfill({ status, json: { error } }), { times: 1 });
}

/** What a member sees of a vote once its group is deleted. */
async function checkDeletedGroup(page: Page, groupPath: string) {
  const groupId = groupPath.split("/")[2]!;
  const origin = new URL(page.url()).origin;
  const headers = { origin };
  const made = await page.request.post(`${origin}/api/events`, {
    headers,
    data: {
      title: "Next party",
      groupId,
      pollOptions: [{ startDate: "2090-01-01" }, { startDate: "2090-01-02" }],
    },
  });
  expect(made.status()).toBe(201);
  const gone = await page.request.delete(`${origin}/api/groups/${groupId}`, { headers, data: {} });
  expect(gone.ok()).toBe(true);
  await page.goto(groupPath);
  const row = page.getByRole("link", { name: /Next party.*Voting closed · 0 of 2 voted/ });
  await expect(row).toBeVisible();
  await expect(row.getByText("Vote", { exact: true })).toHaveCount(0);
  await row.click();
  await expect(page.getByRole("list", { name: "Offered dates" })).toBeVisible();
  // Nobody's calendar is read for a deleted group, so it claims no count.
  await expect(page.getByText(/\d Busy$/)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Save my votes" })).toHaveCount(0);
}

const ticks = (page: Page) => page.getByRole("checkbox", { name: /works for me$/ });

test("a member starts a date vote, a friend votes and the member picks a date", async ({
  page,
  browser,
}) => {
  const { friend, context } = await openSharedEvent(
    page,
    browser,
    {
      owner: { nickname: "พิม", username: "pim_vote" },
      friend: { nickname: "นุ๊ก", username: "nook_vote" },
    },
    { title: "Hotpot", startDate: "2027-03-05" },
  );
  const groupPath = new URL(friend.url()).pathname;

  await page.goto("/events/new");
  await page.getByLabel(/^Title/).fill("Year-end party");
  await page.getByRole("button", { name: "Not sure? Find a date" }).click();
  await expect(page.getByRole("radio", { name: "Just me" })).toHaveCount(0);
  await expect(page.getByRole("radio", { name: "Weekend crew" })).toBeChecked();

  await page.getByRole("button", { name: "Add a date" }).click();
  const sheet = page.getByRole("dialog", { name: "Add a date" });
  await sheet.getByRole("button", { name: /^Start date/ }).click();
  // The days before today cannot be picked, so there is no month to go back to.
  const back = page.getByRole("button", { name: "Previous month" });
  // The sheet starts on tomorrow, which on the last day of a month is one month further on.
  if (await back.isEnabled()) await back.click();
  await expect(back).toBeDisabled();
  await page.keyboard.press("Escape");
  await expectAccessible(page, "add a date sheet");
  await sheet.getByRole("button", { name: "All day" }).click();
  await sheet.getByRole("button", { name: "Add", exact: true }).click();

  await page.getByRole("button", { name: "Start the vote" }).click();
  await expect(page.getByText("Add at least 2 dates.")).toBeVisible();
  await addDate(page);
  await expect(page.getByText("2 of 10")).toBeVisible();
  await expectAccessible(page, "find a date form");
  await page.getByRole("button", { name: "Start the vote" }).click();

  await expect(page.getByRole("heading", { name: "Find a date" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Offered dates" }).getByRole("listitem")).toHaveCount(
    2,
  );

  const eventPath = new URL(page.url()).pathname;
  await friend.goto(groupPath);
  await makeBusy(friend, eventPath);
  const row = friend.getByRole("link", { name: /Year-end party.*Voting · 0 of 2 voted/ });
  await expect(row).toBeVisible();
  await expectAccessible(friend, "group page with a vote");
  await row.click();
  await friend.getByRole("button", { name: "Going", exact: true }).click();
  await expect(friend.getByText("1 going · 1 no reply")).toBeVisible();
  await expect(friend.getByRole("link", { name: "Edit event" })).toHaveCount(0);
  await expectAccessible(friend, "event being voted on");

  // Busy does not stop a tick.
  await expect(friend.getByText("1 Busy")).toBeVisible();
  await ticks(friend).nth(1).check({ force: true });
  // A date that ran out while the page was open is named, not ignored.
  await failOnce(friend, "**/api/polls/*/votes", 400, {
    code: "VALIDATION",
    fields: { optionIds: "pollClosedDate" },
  });
  await friend.getByRole("button", { name: "Save my votes" }).click();
  await expect(friend.getByText("That date is already over.")).toBeVisible();
  await friend.getByRole("button", { name: "Save my votes" }).click();
  await expect(friend.getByText("Votes saved")).toBeVisible();
  await expect(friend.getByRole("link", { name: /Voting · 1 of 2 voted/ })).toBeVisible();

  await page.reload();
  await page.getByRole("link", { name: "Edit event" }).click();
  await expect(page.getByRole("button", { name: "Add a date" })).toHaveCount(0);
  await page.getByLabel(/^Title/).fill("New year party");
  await expectAccessible(page, "edit a vote");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("heading", { name: "New year party" })).toBeVisible();

  await page
    .getByRole("button", { name: /See who can make/ })
    .first()
    .click();
  const who = page.getByRole("dialog");
  await expect(who.getByRole("heading", { name: "Busy · 1" })).toBeVisible();
  await expect(who.getByText("นุ๊ก")).toBeVisible();
  await expect(page.getByText("Secret dinner")).toHaveCount(0);
  await expectAccessible(page, "who can make a date");
  await page.keyboard.press("Escape");

  await page
    .getByRole("button", { name: /^Pick / })
    .nth(1)
    .click();
  const confirm = page.getByRole("dialog");
  await expect(confirm.getByText("1 of 2 people are free.", { exact: false })).toBeVisible();
  await expectAccessible(page, "pick the date sheet");
  // A pick that fails says so in the sheet that covers the page.
  await failOnce(page, "**/api/polls/*/pick", 500, { code: "INTERNAL" });
  await confirm.getByRole("button", { name: /^Pick / }).click();
  await expect(confirm.getByRole("alert")).toBeVisible();
  // Leaving the sheet leaves its error behind.
  await confirm.getByRole("button", { name: "Keep voting" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
  await page
    .getByRole("button", { name: /^Pick / })
    .nth(1)
    .click();
  // The friend has the vote open while the date is picked.
  await friend.goto(eventPath);
  await expect(friend.getByRole("button", { name: "Save my votes" })).toBeVisible();
  await confirm.getByRole("button", { name: /^Pick / }).click();
  await expect(page.getByRole("heading", { name: "Find a date" })).toHaveCount(0);
  await expect(page.getByText("All day", { exact: false })).toBeVisible();

  await friend.getByRole("button", { name: "Save my votes" }).click();
  await expect(friend.getByRole("status")).toContainText("changed");
  await expect(friend.getByRole("button", { name: "Save my votes" })).toHaveCount(0);
  await expect(friend.getByText("All day", { exact: false })).toBeVisible();
  // The answer given during the vote is kept.
  await expect(friend.getByRole("button", { name: "Going", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await checkDeletedGroup(page, groupPath);
  await context.close();
});
