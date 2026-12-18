import { expect, type Page } from "@playwright/test";

/** Signs up through the form and lands on the page after the recovery code. */
export async function signUp(page: Page, nickname: string, username: string) {
  await page.goto("/signup");
  await page.getByLabel("Nickname").fill(nickname);
  await page.getByLabel("Username").fill(username);
  await page.getByLabel(/^Password/).fill("password123");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.getByLabel("I saved my recovery code").check();
  await page.getByRole("button", { name: "Continue" }).click();
}

/** Signs up, then opens the form that creates a group with friends or family. */
export async function signUpAndOpenNewGroup(page: Page, nickname: string, username: string) {
  await signUp(page, nickname, username);
  await page.getByRole("link", { name: /With friends or family/ }).click();
  await expect(page).toHaveURL("/groups/new");
}
