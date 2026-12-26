import { expect, test } from "@playwright/test";

import { expectAccessible, openSharedEvent } from "./support";

test("a friend joins a group, answers an event and the owner sees the names", async ({
  page,
  browser,
}) => {
  const {
    friend: second,
    context,
    eventPath,
  } = await openSharedEvent(
    page,
    browser,
    {
      owner: { nickname: "พิม", username: "pim_rsvp" },
      friend: { nickname: "นุ๊ก", username: "nook_rsvp" },
    },
    {
      title: "Hotpot",
      startDate: "2027-03-05",
      repeat: { frequency: "weekly", end: { kind: "count", count: 3 } },
    },
  );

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
  await context.close();
});
