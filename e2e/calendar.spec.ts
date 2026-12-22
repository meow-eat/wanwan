import { expect, test } from "@playwright/test";

import { expectAccessible, finishSignup } from "./support";

test("switch views, see a multi-day bar and turn a colour off", async ({ page }) => {
  await page.goto("/signup");
  await finishSignup(page, "พิม", "pim_calendar");
  await page.getByRole("link", { name: /Just for me/ }).click();

  const made = await page.request.post("/api/events", {
    headers: { origin: new URL(page.url()).origin },
    data: { title: "เชียงใหม่", startDate: "2027-12-21", endDate: "2027-12-23" },
  });
  expect(made.status()).toBe(201);

  // A day of the strip shows its own to-dos on the same page.
  const strip = page.getByRole("navigation", { name: "This week" });
  await strip.getByRole("link").last().click();
  await expect(strip.getByRole("link").last()).toHaveAttribute("aria-current", "date");
  expect(new URL(page.url()).pathname).toBe("/");
  await expectAccessible(page, "home, another day");
  await strip.getByRole("link").first().click();
  await expect(strip.getByRole("link").first()).toHaveAttribute("aria-current", "date");

  await page.getByRole("link", { name: "Open the calendar" }).click();
  await expect(page).toHaveURL(/\/calendar\/week/);
  await expectAccessible(page, "calendar week");

  await page.goto("/calendar/month?date=2027-12-21");
  await expect(page.getByRole("heading", { name: "December 2027" })).toBeVisible();
  await expect(page.getByTestId("event-bar")).toHaveCount(1);
  await expect(page.getByRole("link", { name: /เชียงใหม่/ })).toBeVisible();
  await expectAccessible(page, "calendar month");

  await page.getByRole("button", { name: "Week" }).click();
  await expect(page.getByRole("heading", { name: "Dec 20 – 26" })).toBeVisible();
  await expect(page.getByTestId("event-bar")).toHaveCount(3);

  await page.getByRole("button", { name: "Day", exact: true }).click();
  // Wait for the Day view: the week it replaces has a link per day of the trip.
  await expect(page.getByRole("heading", { name: /Dec 2\d/ })).not.toContainText("–");
  await expect(page.getByRole("link", { name: /เชียงใหม่/ })).toBeVisible();
  await expectAccessible(page, "calendar day");

  await page.getByRole("button", { name: "Just me" }).click();
  await expect(page.getByRole("link", { name: /เชียงใหม่/ })).toHaveCount(0);
  // The choice is kept on the device, and the event still exists.
  await page.reload();
  await expect(page.getByRole("button", { name: "Just me" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await page.getByRole("button", { name: "Just me" }).click();
  await expect(page.getByRole("link", { name: /เชียงใหม่/ })).toBeVisible();

  await page.getByRole("button", { name: "Add a to-do" }).click();
  await page.getByRole("button", { name: "Add a to-do" }).last().click();
  await page.getByLabel(/^What/).fill("Pack bags");
  await page.getByRole("button", { name: "Add to-do" }).click();
  await expect(page.getByRole("checkbox", { name: 'Mark "Pack bags" as done' })).toBeVisible();
  await expectAccessible(page, "calendar to-do sheet");

  // A tick made in the sheet is still there when it is opened again, and on the card.
  const box = page.getByRole("checkbox", { name: 'Mark "Pack bags" as done' });
  await box.click();
  await expect(page.getByRole("checkbox", { name: 'Mark "Pack bags" as not done' })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /To-do · 1 of 1 done/ })).toBeVisible();
  await page.getByRole("button", { name: /To-do ·/ }).click();
  await expect(page.getByRole("checkbox", { name: 'Mark "Pack bags" as not done' })).toBeVisible();

  // The day picked in the month is the day the other views and the + use.
  await page.goto("/calendar/month?date=2027-12-16");
  await page.getByRole("button", { name: "Sat, Dec 25, 2027" }).click();
  await expect(page.getByRole("link", { name: "Add an event" })).toHaveAttribute(
    "href",
    "/events/new?date=2027-12-25",
  );
  await page.getByRole("button", { name: "Week" }).click();
  await expect(page.getByRole("heading", { name: "Dec 20 – 26" })).toBeVisible();
});
