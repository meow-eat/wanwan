import { expect, test } from "@playwright/test";

import { expectAccessible, finishSignup } from "./support";

test("add, rename, reorder and delete a category, and delete a category", async ({ page }) => {
  await page.goto("/signup");
  await finishSignup(page, "พิม", "pim_categories");
  await page.getByRole("link", { name: /Just for me/ }).click();
  await page.getByRole("link", { name: "Settings" }).click();
  await page.getByRole("link", { name: "Categories" }).click();

  const items = page.getByRole("list", { name: "Your categories" }).getByRole("listitem");
  await expect(page.getByRole("heading", { name: "Categories" })).toBeVisible();
  await expect(items).toHaveCount(5);
  await expect(items.first()).toContainText("Eat");
  await expect(items.first()).toContainText("0 items");
  await expectAccessible(page, "categories");

  await page.getByRole("button", { name: "Add category" }).click();
  await expect(page.getByText("Please fill this in.")).toBeVisible();
  await page.getByLabel(/^Name/).fill("คอนเสิร์ต");
  await page.getByRole("radio", { name: "Purple" }).check({ force: true });
  await page.getByRole("button", { name: "Add category" }).click();
  await expect(items).toHaveCount(6);
  await expect(items.last()).toContainText("คอนเสิร์ต");

  await page.getByRole("button", { name: "Move คอนเสิร์ต up" }).click();
  await expect(items.nth(4)).toContainText("คอนเสิร์ต");
  await page.reload();
  await expect(items.nth(4)).toContainText("คอนเสิร์ต");

  await page.getByRole("button", { name: "Edit คอนเสิร์ต" }).click();
  await expectAccessible(page, "edit category");
  await page.getByRole("dialog").getByLabel(/^Name/).fill("Concerts");
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(items.nth(4)).toContainText("Concerts");

  await page.getByRole("button", { name: "Edit Concerts" }).click();
  await page.getByRole("button", { name: "Delete category" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete category" }).last().click();
  await expect(items).toHaveCount(5);
});

// Non-owner members are covered by the service tests; this checks the owner's page and a stranger.
test("the group owner manages the group's categories and a stranger gets a 404", async ({
  page,
  browser,
}) => {
  await page.goto("/signup");
  await finishSignup(page, "นุ๊ก", "nook_categories");
  await page.getByRole("link", { name: /With friends or family/ }).click();
  await page.getByLabel(/^Group name/).fill("Weekend crew");
  await page.getByRole("button", { name: "Create group" }).click();
  await page.getByRole("link", { name: "Members" }).click();
  await page.getByRole("link", { name: "Categories" }).click();
  await expect(page.getByRole("button", { name: "Add category" })).toBeVisible();
  await expectAccessible(page, "group categories");
  const groupUrl = page.url();

  const stranger = await browser.newContext();
  const other = await stranger.newPage();
  await other.goto("/signup");
  await finishSignup(other, "มิว", "mew_categories");
  await other.goto(groupUrl);
  await expect(other.getByRole("heading", { name: "We can't find that page" })).toBeVisible();
  await expect(other.getByRole("button", { name: "Add category" })).toHaveCount(0);
  await stranger.close();
});
