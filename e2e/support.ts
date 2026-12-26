import AxeBuilder from "@axe-core/playwright";
import { type Browser, expect, type Page, request } from "@playwright/test";

export async function expectAccessible(page: Page, name: string) {
  // Next streams the page body in after the loading skeleton and swaps it in, so a scan during the
  // swap can report problems the finished page does not have. Polling the scan retries until the
  // page settles, and a real violation still fails with the axe rule names.
  await expect(page).toHaveTitle(/.+/);
  await expect
    .poll(async () => {
      const { violations } = await new AxeBuilder({ page }).analyze();
      return violations.map(
        (v) => `${name}: ${v.id} ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
      );
    })
    .toEqual([]);
}

/** Fills the Sign up form on the current page and passes the recovery code step. */
export async function finishSignup(page: Page, nickname: string, username: string) {
  await page.getByLabel("Nickname").fill(nickname);
  await page.getByLabel("Username").fill(username);
  await page.getByLabel(/^Password/).fill("password123");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.getByLabel("I saved my recovery code").check();
  await page.getByRole("button", { name: "Continue" }).click();
}

/** Signs up, then opens the form that creates a group with friends or family. */
export async function signUpAndOpenNewGroup(page: Page, nickname: string, username: string) {
  await page.goto("/signup");
  await finishSignup(page, nickname, username);
  await page.getByRole("link", { name: /With friends or family/ }).click();
  await expect(page).toHaveURL("/groups/new");
}

/** Signs up as the group owner, makes a friends group and opens its Invite screen. */
export async function openInviteScreen(
  page: Page,
  owner: { nickname: string; username: string },
  groupName: string,
) {
  await page.goto("/signup");
  await finishSignup(page, owner.nickname, owner.username);
  await page.getByRole("link", { name: /With friends or family/ }).click();
  await page.getByLabel(/^Group name/).fill(groupName);
  await page.getByRole("button", { name: "Create group" }).click();
  await page.getByRole("link", { name: "Members" }).click();
  await page.getByRole("link", { name: "Invite people" }).click();
  await expect(page.getByRole("heading", { name: "Invite friends" })).toBeVisible();
}

/** Makes a 7 day link on the Invite screen and returns it. */
export async function makeInviteLink(page: Page) {
  await page.getByRole("button", { name: "7 days" }).click();
  await page.getByRole("button", { name: "Create link" }).click();
  await expect(page.getByAltText("QR code for the invite link")).toBeVisible();
  return (await page.getByTestId("invite-url").textContent())!;
}

/**
 * Creates an account through the API without a browser, so a later visitor starts signed out with no
 * cookie to clear (clearing one after a UI sign-up can race the page that is still setting it).
 */
export async function registerAccount(baseURL: string, nickname: string, username: string) {
  const api = await request.newContext({ baseURL, extraHTTPHeaders: { origin: baseURL } });
  const response = await api.post("/api/auth/signup", {
    data: { username, nickname, password: "password123", timezone: "Asia/Bangkok" },
  });
  await api.dispose();
  expect(response.ok()).toBe(true);
}

/**
 * Logs in on the Log in page. It waits until the page is idle first: a field filled before React
 * takes over the form is wiped, which showed up as an empty Username right after a fresh build.
 */
export async function logIn(page: Page, username: string) {
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel(/^Password/).fill("password123");
  await page.getByRole("button", { name: "Log in" }).click();
}

type Person = { nickname: string; username: string };

/**
 * A group with its owner on `page` and a friend who joined through the link on a second page, plus
 * one event made through the API, as the form has its own test.
 */
export async function openSharedEvent(
  page: Page,
  browser: Browser,
  names: { owner: Person; friend: Person },
  event: object,
) {
  await openInviteScreen(page, names.owner, "Weekend crew");
  const url = await makeInviteLink(page);
  const { origin } = new URL(url);
  await registerAccount(origin, names.friend.nickname, names.friend.username);

  const context = await browser.newContext({ baseURL: origin });
  const friend = await context.newPage();
  await friend.goto(url);
  await friend.getByRole("link", { name: "Join group" }).click();
  await friend.getByRole("link", { name: "Log in" }).click();
  await logIn(friend, names.friend.username);
  await friend.getByRole("button", { name: "Join group" }).click();
  await expect(friend).toHaveURL(/\/groups\/[\w-]+$/);

  const groupId = new URL(friend.url()).pathname.split("/")[2]!;
  const created = await page.request.post("/api/events", {
    headers: { origin },
    data: { ...event, groupId },
  });
  expect(created.ok()).toBe(true);
  return { friend, context, eventPath: `/events/${(await created.json()).event.id}` };
}
