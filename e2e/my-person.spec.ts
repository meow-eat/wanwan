import { expect, test } from "@playwright/test";

import { unpairWord } from "../src/domain/duo";
import { expectAccessible, finishSignup } from "./support";

test("two people pair, rename each other privately and unpair", async ({ page, browser }) => {
  await page.goto("/signup");
  await finishSignup(page, "พิม", "pim_duo");
  await page.getByRole("link", { name: /With my person/ }).click();
  await expect(page.getByRole("heading", { name: "My person" })).toBeVisible();
  await expectAccessible(page, "add my person");
  await page.getByRole("button", { name: "Create invite link" }).click();
  await expect(page.getByAltText("QR code for the invite link")).toBeVisible();
  const url = (await page.getByTestId("invite-url").textContent())!;
  await expectAccessible(page, "add my person with link");

  // The same person cannot accept their own link.
  await page.goto(url);
  await expect(page.getByRole("heading", { name: "This is your own link" })).toBeVisible();

  const other = await browser.newContext({ baseURL: new URL(url).origin });
  const second = await other.newPage();
  await second.goto(url);
  await expect(second.getByRole("heading", { name: "พิม wants you as their person" })).toBeVisible();
  await expectAccessible(second, "personal link preview");
  await second.getByRole("link", { name: "Be their person" }).click();
  await finishSignup(second, "มิว", "mew_duo");
  await expect(second).toHaveURL(url);
  await second.getByRole("button", { name: "Be their person" }).click();
  await expect(second.getByRole("heading", { name: "My person" })).toBeVisible();
  await expect(second.getByText("พิม", { exact: true })).toBeVisible();
  await expectAccessible(second, "my person");
  await second.getByRole("link", { name: /Special days/ }).click();
  await expect(second).toHaveURL(/\/settings\/special-days$/);
  await second.goto("/my-person");

  // A third visitor sees the link has been used.
  const third = await (await browser.newContext({ baseURL: new URL(url).origin })).newPage();
  await third.goto(url);
  await expect(third.getByRole("heading", { name: "This invite is not valid" })).toBeVisible();

  // Pim sets a private name; only Pim sees it.
  await page.goto("/my-person");
  await page.getByRole("link", { name: "Edit name (only you see)" }).click();
  await expect(page.getByRole("heading", { name: "Edit name" })).toBeVisible();
  await expectAccessible(page, "edit private name");
  await page.getByLabel("Name only you see").fill("หมีน้อย");
  await page.getByRole("button", { name: "Save name" }).click();
  await expect(page.getByText("หมีน้อย", { exact: true })).toBeVisible();
  await second.reload();
  await expect(second.getByText("หมีน้อย")).toHaveCount(0);

  // Unpair needs the word.
  await page.getByRole("button", { name: "Remove หมีน้อย as my person" }).click();
  const sheet = page.getByRole("dialog");
  await expectAccessible(page, "remove my person");
  await expect(sheet.getByRole("button", { name: "Remove หมีน้อย", exact: true })).toBeDisabled();
  await sheet.getByLabel(`Type ${unpairWord} to confirm`).fill(unpairWord);
  await sheet.getByRole("button", { name: "Remove หมีน้อย", exact: true }).click();
  await expect(page).toHaveURL(/\/groups$/);
  await expect(page.getByText("Add one special person")).toBeVisible();
  await second.goto("/groups");
  await expect(second.getByText("Add one special person")).toBeVisible();
  await other.close();
});
