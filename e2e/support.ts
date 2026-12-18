import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

export async function expectAccessible(page: Page, name: string) {
  // Next streams the title in; wait for it before scanning.
  await expect(page).toHaveTitle(/.+/);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(
    violations.map((v) => `${name}: ${v.id} ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
  ).toEqual([]);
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
