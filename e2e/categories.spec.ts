import { expect, test } from "@playwright/test";

import { expectAccessible, finishSignup } from "./support";

test("add, edit, reorder and delete a category", async ({ page }) => {
  await page.goto("/signup");
  await finishSignup(page, "พิม", "pim_categories");
  await page.getByRole("link", { name: /Just for me/ }).click();
  await page.getByRole("link", { name: "Settings" }).click();
  await page.getByRole("link", { name: "Categories" }).click();

  const items = page.getByRole("list", { name: "Your categories" }).getByRole("listitem");
  await expect(page.getByRole("heading", { name: "Categories" })).toBeVisible();
  await expect(items).toHaveCount(5);
  await expect(items.first()).toContainText("Eat");
  await expect(items.first()).toContainText("Not used yet");
  await expectAccessible(page, "categories");

  await page.getByRole("link", { name: "New category" }).click();
  await expectAccessible(page, "new category");
  await page.getByRole("button", { name: "Add category" }).click();
  await expect(page.getByText("Please fill this in.")).toBeVisible();
  await page.getByLabel(/^Name/).fill("คอนเสิร์ต");
  await page.getByRole("radio", { name: "Lavender" }).check({ force: true });
  await page.getByRole("button", { name: "Add category" }).click();
  await expect(items).toHaveCount(6);
  await expect(items.last()).toContainText("คอนเสิร์ต");

  // Drag the grip of the last row up over the one above it.
  const grip = page.getByRole("button", { name: "Reorder คอนเสิร์ต" });
  const from = (await grip.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2, from.y - 20, { steps: 8 });
  await page.mouse.move(from.x + from.width / 2, from.y - from.height - 10, { steps: 8 });
  // The list moves before the save ends, and a reload would cancel the save: wait for the answer.
  const saved = page.waitForResponse(
    (response) => response.request().method() === "PUT" && response.url().endsWith("/order"),
  );
  await page.mouse.up();
  await expect(items.nth(4)).toContainText("คอนเสิร์ต");
  expect((await saved).ok()).toBe(true);
  await page.reload();
  await expect(items.nth(4)).toContainText("คอนเสิร์ต");

  await page.getByRole("link", { name: /^คอนเสิร์ต/ }).click();
  await expect(page.getByRole("heading", { name: "Edit category" })).toBeVisible();
  await expectAccessible(page, "edit category");
  await page.getByLabel(/^Name/).fill("Concerts");
  await page.getByRole("radio", { name: "Sky" }).check({ force: true });
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(items.nth(4)).toContainText("Concerts");

  await page.getByRole("link", { name: /^Concerts/ }).click();
  await page.getByRole("button", { name: "Delete category" }).click();
  await expect(page.getByRole("dialog")).toContainText('Delete "Concerts"?');
  await page.getByRole("dialog").getByRole("button", { name: "Delete category" }).click();
  await expect(items).toHaveCount(5);
});

const KEYBOARD_PICKUP_SETTLE_MS = 300;

test("a category can be moved with the keyboard", async ({ page }) => {
  await page.goto("/signup");
  await finishSignup(page, "นุ่น", "noon_categories");
  await page.getByRole("link", { name: /Just for me/ }).click();
  await page.goto("/settings/categories");
  const items = page.getByRole("list", { name: "Your categories" }).getByRole("listitem");
  await expect(items).toHaveCount(5);

  const grip = page.getByRole("button", { name: "Reorder Surprise" });
  await grip.focus();
  await page.keyboard.press("Space");
  await expect(grip).toHaveAttribute("aria-pressed", "true");
  // dnd-kit starts listening for the arrow keys a moment after the pick-up. A key pressed before
  // that is dropped, which made this test fail about half the time on the production build.
  await page.waitForTimeout(KEYBOARD_PICKUP_SETTLE_MS);
  await page.keyboard.press("ArrowUp");
  // The row it moves over slides down to make room: wait for that before dropping.
  await expect(items.nth(3)).toHaveCSS("transform", /matrix\(1, 0, 0, 1, 0, [1-9]/);
  await page.keyboard.press("Space");
  await expect(items.nth(3)).toContainText("Surprise");
});

// Non-owner members are covered by the service tests; this checks the owner's pages and a stranger.
test("the group owner manages the group's categories and a stranger gets a 404", async ({
  page,
  browser,
}) => {
  await page.goto("/signup");
  await finishSignup(page, "นุ๊ก", "nook_categories");
  await page.getByRole("link", { name: /With friends or family/ }).click();
  await page.getByLabel(/^Group name/).fill("Weekend crew");
  await page.getByRole("button", { name: "Create group" }).click();
  await expect(page.getByRole("heading", { name: "Weekend crew" })).toBeVisible();
  await page.goto("/settings/categories");
  await expectAccessible(page, "categories with groups");
  await page.getByRole("link", { name: /Weekend crew/ }).click();
  await expect(page.getByRole("link", { name: "New category" })).toBeVisible();
  await expectAccessible(page, "group categories");
  const groupUrl = page.url();

  const stranger = await browser.newContext();
  const other = await stranger.newPage();
  await other.goto("/signup");
  await finishSignup(other, "มิว", "mew_categories");
  await other.goto(groupUrl);
  await expect(other.getByRole("heading", { name: "We can't find that page" })).toBeVisible();
  await expect(other.getByRole("link", { name: "New category" })).toHaveCount(0);
  await stranger.close();
});
