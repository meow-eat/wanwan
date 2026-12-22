import { expect, test } from "@playwright/test";

import { expectAccessible, finishSignup } from "./support";

test("a clear day, then add, tick and delete a to-do", async ({ page }) => {
  await page.goto("/signup");
  await finishSignup(page, "พิม", "pim_today");
  await page.getByRole("link", { name: /Just for me/ }).click();

  await expect(page.getByRole("heading", { name: "A clear day" })).toBeVisible();
  await expectAccessible(page, "today, clear day");

  await page.getByRole("button", { name: "Add a to-do" }).click();
  await page.getByLabel(/^What/).fill("ซื้อนม");
  await expectAccessible(page, "add to-do");
  await page.getByRole("button", { name: "Add to-do" }).click();

  const list = page.getByRole("list", { name: "To-do list" });
  await expect(list.getByRole("listitem")).toHaveCount(1);
  await expect(page.getByRole("heading", { name: /To-do · 0 of 1/i })).toBeVisible();

  await page.getByRole("button", { name: "Add a to-do" }).click();
  await page.getByLabel(/^What/).fill("Call the landlord");
  await page.getByRole("button", { name: "Add to-do" }).click();
  await expect(list.getByRole("listitem")).toHaveCount(2);
  await expectAccessible(page, "today with to-dos");

  await page.getByRole("checkbox", { name: 'Mark "ซื้อนม" as done' }).click();
  await expect(page.getByRole("checkbox", { name: 'Mark "ซื้อนม" as not done' })).toBeVisible();
  await expect(page.getByRole("heading", { name: /To-do · 1 of 2/i })).toBeVisible();
  // The tick is saved: it is still there after a reload.
  await page.reload();
  await expect(page.getByRole("checkbox", { name: 'Mark "ซื้อนม" as not done' })).toBeVisible();

  await page.getByRole("button", { name: 'Edit "Call the landlord"' }).click();
  await page.getByRole("button", { name: "Delete to-do" }).click();
  await page.getByRole("button", { name: "Delete to-do" }).last().click();
  await expect(list.getByRole("listitem")).toHaveCount(1);
});
