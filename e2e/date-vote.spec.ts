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

test("a member starts a date vote, and a friend finds it on the group page", async ({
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

  await expect(page.getByRole("heading", { name: "Choosing a date" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Offered dates" }).getByRole("listitem")).toHaveCount(
    2,
  );

  await friend.goto(groupPath);
  const row = friend.getByRole("link", { name: /Year-end party.*Choosing a date · 2 dates/ });
  await expect(row).toBeVisible();
  await expectAccessible(friend, "group page with a vote");
  await row.click();
  await friend.getByRole("button", { name: "Going", exact: true }).click();
  await expect(friend.getByText("1 going · 1 no reply")).toBeVisible();
  await expect(friend.getByRole("link", { name: "Edit event" })).toHaveCount(0);
  await expectAccessible(friend, "event being voted on");

  await page.reload();
  await page.getByRole("link", { name: "Edit event" }).click();
  await expect(page.getByRole("button", { name: "Add a date" })).toHaveCount(0);
  await page.getByLabel(/^Title/).fill("New year party");
  await expectAccessible(page, "edit a vote");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("heading", { name: "New year party" })).toBeVisible();
  await context.close();
});
