import { expect, test } from "@playwright/test";

import { expectAccessible, finishSignup } from "./support";

test("add, edit and delete a birthday that only its owner sees", async ({ page, browser }) => {
  await page.goto("/signup");
  await finishSignup(page, "พิม", "pim_special");
  await page.goto("/settings/special-days");
  await expect(page.getByRole("heading", { name: "Nothing here yet" })).toBeVisible();
  await expectAccessible(page, "special days empty");

  await page.getByRole("link", { name: "Add a special day" }).click();
  await expect(page.getByRole("heading", { name: "Add birthday" })).toBeVisible();
  // Without My person there is no Anniversary to pick.
  await expect(page.getByRole("button", { name: "Anniversary" })).toHaveCount(0);
  await expectAccessible(page, "add birthday");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Please fill this in.")).toBeVisible();

  await page.getByLabel(/^Name/).fill("Mew's birthday");
  await page.getByRole("button", { name: /^Date:/ }).click();
  await page.getByLabel("Year", { exact: true }).selectOption("1995");
  await page.getByLabel("Month", { exact: true }).selectOption("2");
  await page.getByRole("button", { name: /Feb 14, 1995/ }).click();
  await expect(page.getByRole("button", { name: /^Date:/ })).toContainText("Feb 14, 1995");
  await page.getByRole("button", { name: "Save" }).click();

  const items = page.getByRole("list", { name: "Special days" }).getByRole("listitem");
  await expect(items).toHaveCount(1);
  await expect(items.first()).toContainText("Mew's birthday");
  await expect(items.first()).toContainText("Feb 14 · yearly");
  await expectAccessible(page, "special days list");

  // Mew has an account of their own and never sees it.
  const other = await (
    await browser.newContext({ baseURL: page.url().split("/settings")[0] })
  ).newPage();
  await other.goto("/signup");
  await finishSignup(other, "มิว", "mew_special");
  await other.goto("/settings/special-days");
  await expect(other.getByRole("heading", { name: "Nothing here yet" })).toBeVisible();

  await items.first().getByRole("link").click();
  await expect(page.getByRole("heading", { name: "Edit birthday" })).toBeVisible();
  await expectAccessible(page, "edit birthday");
  await page.getByLabel(/^Name/).fill("Mew");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(items.first()).toContainText("Mew");

  await items.first().getByRole("link").click();
  await page.getByRole("button", { name: "Delete special day" }).click();
  await expect(page.getByRole("dialog")).toContainText('Delete "Mew"?');
  await page.getByRole("dialog").getByRole("button", { name: "Delete special day" }).click();
  await expect(page.getByRole("heading", { name: "Nothing here yet" })).toBeVisible();
});
