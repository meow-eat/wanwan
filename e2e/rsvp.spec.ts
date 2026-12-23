import { expect, test } from "@playwright/test";

import {
  expectAccessible,
  logIn,
  makeInviteLink,
  openInviteScreen,
  registerAccount,
} from "./support";

test("a friend joins a group, answers an event and the owner sees the names", async ({
  page,
  browser,
}) => {
  await openInviteScreen(page, { nickname: "พิม", username: "pim_rsvp" }, "Weekend crew");
  const url = await makeInviteLink(page);
  const { origin } = new URL(url);
  await registerAccount(origin, "นุ๊ก", "nook_rsvp");

  const friend = await browser.newContext({ baseURL: origin });
  const second = await friend.newPage();
  await second.goto(url);
  await second.getByRole("link", { name: "Join group" }).click();
  await second.getByRole("link", { name: "Log in" }).click();
  await logIn(second, "nook_rsvp");
  await second.getByRole("button", { name: "Join group" }).click();
  await expect(second).toHaveURL(/\/groups\/[\w-]+$/);

  // The owner makes an event in the group through the API, as the form has its own test.
  const groupId = new URL(second.url()).pathname.split("/")[2]!;
  const created = await page.request.post("/api/events", {
    headers: { origin },
    data: {
      title: "Hotpot",
      groupId,
      startDate: "2027-03-05",
      repeat: { frequency: "weekly", end: { kind: "count", count: 3 } },
    },
  });
  expect(created.ok()).toBe(true);
  const eventPath = `/events/${(await created.json()).event.id}`;

  await second.goto(eventPath);
  await expect(second.getByText("2 no reply")).toBeVisible();
  await expect(second.getByText("Your answer is for every repeat.")).toBeVisible();
  const going = second.getByRole("button", { name: "Going", exact: true });
  await going.click();
  await expect(going).toHaveAttribute("aria-pressed", "true");
  await expect(second.getByText("1 going · 1 no reply")).toBeVisible();
  await second.getByRole("button", { name: "Maybe" }).click();
  await expect(second.getByText("1 maybe · 1 no reply")).toBeVisible();
  await expectAccessible(second, "event with answers");

  await page.goto(eventPath);
  await page.getByRole("button", { name: /See names/ }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByRole("heading", { name: "Maybe · 1" })).toBeVisible();
  await expect(sheet.getByText("นุ๊ก")).toBeVisible();
  await expect(sheet.getByText("พิม (You)")).toBeVisible();
  await expectAccessible(page, "who is coming");
  await friend.close();
});
