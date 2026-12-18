import { expect, test } from "@playwright/test";

import {
  expectAccessible,
  finishSignup,
  makeInviteLink,
  openInviteScreen,
  registerAccount,
} from "./support";

test("an owner makes a link, a new person signs up through it and joins", async ({
  page,
  browser,
}) => {
  await openInviteScreen(page, { nickname: "พิม", username: "pim_invites" }, "Weekend crew");
  await expectAccessible(page, "invite");
  const url = await makeInviteLink(page);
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
  await expect(page.getByText("Link revoked")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Active links" })).toHaveCount(0);
  const visitor = await (await browser.newContext({ baseURL: new URL(url).origin })).newPage();
  await visitor.goto(url);
  await expect(visitor.getByRole("heading", { name: "This invite is not valid" })).toBeVisible();
  await expectAccessible(visitor, "invite not valid");
  await friend.close();
});

test("someone with an account opens the link, logs in from Sign up and lands back to join", async ({
  page,
  browser,
}) => {
  await openInviteScreen(page, { nickname: "พิม", username: "pim_login" }, "Movie night");
  const url = await makeInviteLink(page);

  // The friend already has an account and opens the link signed out.
  const { origin } = new URL(url);
  await registerAccount(origin, "นุ๊ก", "nook_login");
  const friend = await browser.newContext({ baseURL: origin });
  const second = await friend.newPage();
  await second.goto(url);
  await second.getByRole("link", { name: "Join group" }).click();
  await second.getByRole("link", { name: "Log in" }).click();
  await second.getByLabel("Username").fill("nook_login");
  await second.getByLabel(/^Password/).fill("password123");
  await second.getByRole("button", { name: "Log in" }).click();

  await expect(second).toHaveURL(url);
  await second.getByRole("button", { name: "Join group" }).click();
  await expect(second.getByRole("heading", { name: "Movie night" })).toBeVisible();
  await friend.close();
});
