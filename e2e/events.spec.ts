import { expect, type Page, test } from "@playwright/test";

import { expectAccessible, finishSignup } from "./support";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MAX_MONTH_STEPS = 36;

/** Opens the calendar under a date button, steps to the month and taps the day. */
async function pickDate(page: Page, button: "Start date" | "End date", date: string) {
  await page.getByRole("button", { name: new RegExp(`^${button}:`) }).click();
  const calendar = page.getByRole("dialog");
  const [year, month, day] = date.split("-").map(Number) as [number, number, number];
  const weekday = WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  const dayButton = calendar.getByRole("button", {
    name: `${weekday}, ${MONTHS[month - 1]} ${day}, ${year}`,
  });
  for (let step = 0; step < MAX_MONTH_STEPS && !(await dayButton.isVisible()); step++) {
    await calendar.getByRole("button", { name: "Next month" }).click();
  }
  await dayButton.click();
}

/** Opens the time selects under a time button and sets the hour and minute (24 hours). */
async function pickTime(page: Page, button: "Start time" | "End time", time: [string, string]) {
  await page.getByRole("button", { name: new RegExp(`^${button}:`) }).click();
  const sheet = page.getByRole("dialog");
  const part = button === "Start time" ? "Starts" : "Ends";
  await sheet.getByLabel(`${part} hour`).selectOption(time[0]);
  await sheet.getByLabel(`${part} minute`).selectOption(time[1]);
  // The selects sit over the next row, so close them as a person would before the next tap.
  await page.keyboard.press("Escape");
}

test("create, edit and delete an event", async ({ page }) => {
  await page.goto("/signup");
  await finishSignup(page, "พิม", "pim_events");
  await page.getByRole("link", { name: /Just for me/ }).click();

  await page.goto("/events/new");
  await expect(page.getByRole("heading", { name: "New event" })).toBeVisible();
  await expectAccessible(page, "new event");

  // A title is required.
  await page.getByRole("button", { name: "Save event" }).click();
  await expect(page.getByText("Please fill this in.")).toBeVisible();

  await page.getByLabel(/^Title/).fill("หมูกระทะ");
  await pickDate(page, "Start date", "2027-03-05");
  await pickTime(page, "Start time", ["19", "00"]);
  await pickTime(page, "End time", ["21", "30"]);
  await page.getByLabel("Place").fill("Shabu Shabu, Ari");
  await page.getByRole("radio", { name: "Eat" }).check({ force: true });
  await page.getByRole("button", { name: "Repeat" }).click();
  await page.getByRole("radio", { name: /Every month/ }).check({ force: true });
  await page.getByRole("dialog").getByRole("button", { name: "Done" }).click();
  await page.getByRole("button", { name: "Remind me" }).click();
  await page.getByRole("checkbox", { name: "1 hour before" }).check({ force: true });
  await page.getByRole("dialog").getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("button", { name: "Repeat: Every month" })).toBeVisible();
  await page.getByRole("button", { name: "Save event" }).click();

  await expect(page.getByRole("heading", { name: "หมูกระทะ" })).toBeVisible();
  await expect(page.getByText("Fri, Mar 5, 2027")).toBeVisible();
  await expect(page.getByText("Repeats monthly")).toBeVisible();
  await expect(page.getByRole("link", { name: "Open in Maps" })).toHaveAttribute(
    "href",
    /google\.com\/maps\/search/,
  );
  await expectAccessible(page, "event detail");

  await page.getByRole("link", { name: "Edit event" }).click();
  await expect(page.getByRole("heading", { name: "Edit event" })).toBeVisible();
  await expectAccessible(page, "edit event");
  await page.getByLabel(/^Title/).fill("Hotpot night");
  await pickTime(page, "End time", ["20", "00"]);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("heading", { name: "Hotpot night" })).toBeVisible();

  await page.getByRole("link", { name: "Edit event" }).click();
  await page.getByRole("button", { name: "Delete event" }).click();
  await expect(page.getByRole("dialog")).toContainText("every event in the series");
  await page.getByRole("dialog").getByRole("button", { name: "Delete all events" }).click();
  await expect(page).toHaveURL("/");
});

test("a trip over several days shows how long it is", async ({ page }) => {
  await page.goto("/signup");
  await finishSignup(page, "แป้ง", "pang_events");
  await page.getByRole("link", { name: /Just for me/ }).click();
  await page.goto("/events/new");
  await page.getByLabel(/^Title/).fill("Chiang Mai trip");
  await pickDate(page, "Start date", "2027-03-05");
  await pickDate(page, "End date", "2027-03-07");
  await expect(page.getByText("3 days")).toBeVisible();
  // The end day cannot be picked before the start.
  await page.getByRole("button", { name: /^End date/ }).click();
  await expect(page.getByRole("button", { name: "Thu, Mar 4, 2027" })).toBeDisabled();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "All day" }).click();
  await expect(page.getByRole("button", { name: /^Start time/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Save event" }).click();
  await expect(page.getByRole("heading", { name: "Chiang Mai trip" })).toBeVisible();
  await expect(page.getByText(/Mar 5, 2027 – .*Mar 7, 2027/)).toBeVisible();
});

test("every 2 weeks and hiding from friends are saved, and the rest of the page waits", async ({
  page,
}) => {
  await page.goto("/signup");
  await finishSignup(page, "นิว", "new_events");
  await page.getByRole("link", { name: /Just for me/ }).click();
  await page.goto("/events/new");
  await page.getByLabel(/^Title/).fill("Book club");
  await page.getByRole("button", { name: "Repeat" }).click();
  await page.getByRole("radio", { name: /Every 2 weeks/ }).check({ force: true });
  await page.getByRole("dialog").getByRole("button", { name: "Done" }).click();
  await page.getByRole("button", { name: "Friends see: Busy" }).click();
  await page.getByRole("radio", { name: /Nothing/ }).check({ force: true });
  await page.getByRole("dialog").getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("button", { name: "Friends see: Nothing" })).toBeVisible();
  await page.getByRole("button", { name: "Save event" }).click();

  await expect(page.getByText("Repeats every 2 weeks")).toBeVisible();
  await expect(page.getByText("Hidden: only you see this")).toBeVisible();
  // Bill, photos and comments come later; the cards are drawn and switched off. A personal event
  // has nobody to answer it.
  await expect(page.getByRole("heading", { name: "Comments" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Send" })).toBeDisabled();
  await expect(page.getByRole("heading", { name: "Are you going?" })).toHaveCount(0);
  await expectAccessible(page, "event detail with the later cards");
});

test("an end before the start shows a field error", async ({ page }) => {
  await page.goto("/signup");
  await finishSignup(page, "นุ่น", "noon_events");
  await page.getByRole("link", { name: /Just for me/ }).click();
  await page.goto("/events/new");
  await page.getByLabel(/^Title/).fill("Backwards");
  await pickDate(page, "Start date", "2027-03-05");
  await pickTime(page, "End time", ["08", "00"]);
  await page.getByRole("button", { name: "Save event" }).click();
  await expect(page.getByText("The end cannot be before the start.")).toBeVisible();
});

test("someone else's event is a not found page", async ({ page, browser }) => {
  await page.goto("/signup");
  await finishSignup(page, "พิม", "pim_private_event");
  await page.getByRole("link", { name: /Just for me/ }).click();
  await page.goto("/events/new");
  await page.getByLabel(/^Title/).fill("Surprise");
  await page.getByRole("button", { name: "Save event" }).click();
  await expect(page.getByRole("heading", { name: "Surprise" })).toBeVisible();
  const url = page.url();

  const other = await browser.newContext();
  const otherPage = await other.newPage();
  await otherPage.goto("/signup");
  await finishSignup(otherPage, "มิว", "mew_private_event");
  await otherPage.goto(url);
  // The page streams in after its shell, so the status is already sent: the body tells.
  await expect(otherPage.getByRole("heading", { name: "Surprise" })).toHaveCount(0);
  await expect(otherPage.getByText("We can't find that page")).toBeVisible();
  await other.close();
});
