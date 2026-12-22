import { expect, type Page, test } from "@playwright/test";

import { expectAccessible, finishSignup } from "./support";

async function newUser(page: Page, username: string) {
  await page.goto("/signup");
  await finishSignup(page, "พิม", username);
  await page.getByRole("link", { name: /Just for me/ }).click();
  await expect(page.getByRole("heading", { name: "A clear day" })).toBeVisible();
}

test("create a plan, preview it, apply it, then delete it", async ({ page }) => {
  await newUser(page, "pim_plans");
  await page.getByRole("link", { name: "Start a plan" }).click();
  await page.getByLabel(/^Plan name/).fill("Study plan");
  await expectAccessible(page, "new plan");

  await page.getByRole("button", { name: "Add task" }).click();
  await page.getByLabel(/^Task/).fill("Vocab: 20 words");
  await page.getByLabel("Detail for this task").fill("From the list");
  await page.getByRole("button", { name: "Every day", exact: true }).click();
  await expectAccessible(page, "add a plan task");
  await page.getByRole("dialog").getByRole("button", { name: "Add task" }).click();

  await page.getByRole("button", { name: "Preview" }).click();
  await expect(page.getByRole("heading", { name: "Preview" })).toBeVisible();
  await expect(page.getByText("Study plan")).toBeVisible();
  await expectAccessible(page, "plan preview");

  // Preview wrote nothing.
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "A clear day" })).toBeVisible();
  await page.goBack();

  await page.getByRole("button", { name: "Apply to my to-dos" }).click();
  await expect(page.getByText("0 of 28 done")).toBeVisible();
  await expectAccessible(page, "plan detail");

  await page.getByRole("link", { name: "Go to Today" }).click();
  const list = page.getByRole("list", { name: "To-do list" });
  await expect(list.getByRole("listitem")).toHaveCount(1);
  await expect(list.getByText("From the list")).toBeVisible();
  await expectAccessible(page, "today with a plan to-do");

  await list.getByRole("link", { name: "Study plan" }).click();
  await page.getByRole("button", { name: "Delete plan" }).click();
  await expectAccessible(page, "delete plan");
  await page.getByRole("dialog").getByRole("button", { name: "Delete plan" }).click();
  await expect(page.getByRole("heading", { name: "No plans yet" })).toBeVisible();
  await expectAccessible(page, "no plans");

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "A clear day" })).toBeVisible();
});

test("write a day-by-day plan with Paste a list, and keep it private", async ({
  page,
  browser,
}) => {
  await newUser(page, "pim_days");
  await page.goto("/plans/new");
  await page.getByLabel(/^Plan name/).fill("Reading");
  await page.getByRole("button", { name: "Day by day" }).click();
  await page.getByRole("button", { name: /Plan each day/ }).click();
  await expect(page.getByRole("button", { name: "Save days" })).toBeVisible();
  await expectAccessible(page, "plan days");

  await page.getByRole("button", { name: "Paste a list" }).click();
  await expect(page.getByRole("heading", { name: "Paste a list" })).toBeVisible();
  await page.getByLabel(/^Your list/).fill("Ch. 1\nCh. 2");
  await expectAccessible(page, "paste a list");
  await page.getByRole("button", { name: "Fill the days" }).click();
  await expect(page.getByRole("button", { name: "Save days" })).toBeVisible();
  await page.getByRole("button", { name: "Split a range" }).click();
  await expect(page.getByRole("heading", { name: "Split a range" })).toBeVisible();
  await page.getByLabel(/^What to do/).fill("Read");
  await page.getByLabel(/^From/).fill("Ch. 1");
  await page.getByLabel(/^To/).fill("Ch. 4");
  await expectAccessible(page, "split a range");

  await page.goto("/plans");
  await expect(page.getByText("Not applied")).toBeVisible();
  await expectAccessible(page, "plans list");
  await page.getByRole("link", { name: /Reading/ }).click();
  await expect(page.getByText("Not applied yet")).toBeVisible();
  const url = page.url();

  const other = await browser.newContext();
  const stranger = await other.newPage();
  await newUser(stranger, "mew_days");
  await stranger.goto(url);
  await expect(stranger.getByText("Reading")).toHaveCount(0);
  await other.close();
});

test("a failed save says so, and Try again repeats what failed", async ({ page }) => {
  await newUser(page, "pim_fail");
  await page.goto("/plans/new");
  await page.getByLabel(/^Plan name/).fill("Reading");
  await page.route("**/api/plans", (route) => route.abort(), { times: 1 });
  await page.getByRole("button", { name: "Save without applying" }).click();
  await page.getByRole("button", { name: "Try again" }).click();
  // The plan page, not the preview.
  await expect(page.getByRole("heading", { name: "Reading" })).toBeVisible();

  await page.goto(`${page.url()}/edit`);
  await page.getByRole("button", { name: "Day by day" }).click();
  await page.getByRole("button", { name: /Plan each day/ }).click();
  await page
    .getByRole("textbox", { name: /^What to do on/ })
    .first()
    .fill("Old text");
  await page.getByRole("button", { name: "Save days" }).click();
  await page.getByRole("button", { name: /Plan each day/ }).click();
  await page.getByRole("button", { name: "Paste a list" }).click();
  await page.getByLabel(/^Your list/).fill("New text");
  await page.getByRole("button", { name: "Fill the days" }).click();
  await page.route("**/api/plans/*", (route) => route.abort(), { times: 1 });
  await page.getByRole("button", { name: "Replace 1 day" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByRole("alert").filter({ hasText: /./ })).toBeVisible();
});
