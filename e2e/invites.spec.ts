import { expect, test } from "@playwright/test";

import { expectAccessible, finishSignup } from "./support";

test("an owner makes a link, a new person signs up through it and joins", async ({
  page,
  browser,
}) => {
  await page.goto("/signup");
  await finishSignup(page, "พิม", "pim_invites");
  await page.getByRole("link", { name: /With friends or family/ }).click();
  await page.getByLabel(/^Group name/).fill("Weekend crew");
  await page.getByRole("button", { name: "Create group" }).click();
  await page.getByRole("link", { name: "Members" }).click();
  await page.getByRole("link", { name: "Invite people" }).click();

  await expect(page.getByRole("heading", { name: "Invite friends" })).toBeVisible();
  await expectAccessible(page, "invite");
  await page.getByRole("button", { name: "7 days" }).click();
  await page.getByRole("button", { name: "Create link" }).click();
  await expect(page.getByAltText("QR code for the invite link")).toBeVisible();
  const url = (await page.getByTestId("invite-url").textContent())!;
  expect(url).toMatch(/\/join\/[\w-]{22}$/);
  await expectAccessible(page, "invite with link");

  // A second person, signed out, opens the link.
  const friend = await browser.newContext({ baseURL: new URL(url).origin });
  const second = await friend.newPage();
  await second.goto(url);
  await expect(
    second.getByRole("heading", { name: "พิม invited you to Weekend crew" }),
  ).toBeVisible();
  await expect(second.getByText("1 member")).toBeVisible();
  await expectAccessible(second, "join preview");

  await second.getByRole("link", { name: "Join group" }).click();
  await finishSignup(second, "นุ๊ก", "nook_invites");
  await expect(second).toHaveURL(url);
  await second.getByRole("button", { name: "Join group" }).click();
  await expect(second.getByRole("heading", { name: "Weekend crew" })).toBeVisible();
  await second.getByRole("link", { name: "Members" }).click();
  await expect(second.getByRole("heading", { name: "2 of 20 people" })).toBeVisible();

  // Opening the link again as a member goes straight to the group.
  await second.goto(url);
  await expect(second.getByRole("heading", { name: "Weekend crew" })).toBeVisible();

  // The owner revokes it; the same page now shows the "not valid" message.
  await page.reload();
  await page.getByRole("button", { name: "Revoke" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Revoke" }).click();
  await expect(page.getByRole("heading", { name: "Active links" })).toHaveCount(0);
  const visitor = await (await browser.newContext({ baseURL: new URL(url).origin })).newPage();
  await visitor.goto(url);
  await expect(visitor.getByRole("heading", { name: "This invite is not valid" })).toBeVisible();
  await expectAccessible(visitor, "invite not valid");
  await friend.close();
});
