import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

async function expectAccessible(page: Page, name: string) {
  // Next streams the title in; wait for it before scanning.
  await expect(page).toHaveTitle(/.+/);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(
    violations.map((v) => `${name}: ${v.id} ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
  ).toEqual([]);
}

test("sign up, save the code, land on Today, log out and back in", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL("/login");
  await expectAccessible(page, "login");

  await page.getByRole("link", { name: "Create an account" }).click();
  await expect(page.getByRole("heading", { name: "Create account" })).toBeVisible();
  await expectAccessible(page, "signup");
  await page.getByLabel("Nickname").fill("นุ๊ก");
  await page.getByLabel("Username").fill("nook");
  const lengthRule = page.getByRole("listitem").filter({ hasText: "At least 8 characters" });
  await page.getByLabel(/^Password/).fill("short");
  await expect(lengthRule).toHaveAttribute("data-met", "false");
  await page.getByLabel(/^Password/).fill("password123");
  await expect(lengthRule).toHaveAttribute("data-met", "true");
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(page.getByLabel(/^Password/)).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL("/signup/recovery-code");
  await expect(page.getByTestId("recovery-word")).toHaveCount(8);
  await expect(page.getByRole("button", { name: "Continue" })).toBeDisabled();
  await expectAccessible(page, "recovery");
  await page.getByLabel("I saved my recovery code").check();
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page).toHaveURL("/welcome");
  await expectAccessible(page, "welcome");
  await page.getByRole("link", { name: /Just for me/ }).click();
  await expect(page.getByText("Hi นุ๊ก")).toBeVisible();
  await expectAccessible(page, "today");

  await page.getByRole("link", { name: "Settings" }).click();
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
  await expectAccessible(page, "settings");
  const hide = page.getByRole("switch", { name: "Hide new events from friends" });
  await hide.click();
  await expect(hide).toBeEnabled();
  await page.reload();
  await expect(hide).toHaveAttribute("aria-checked", "true");

  await page.getByRole("button", { name: "Log out" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL("/login");

  await page.getByLabel("Username").fill("nook");
  await page.getByLabel(/^Password/).fill("wrong-password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("4 tries left");
  await expectAccessible(page, "login error");
  await page.getByLabel(/^Password/).fill("password123");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("Hi นุ๊ก")).toBeVisible();
});

test("public shells are accessible", async ({ page }) => {
  for (const path of ["/forgot", "/offline", "/no-such-page"]) {
    await page.goto(path);
    await expectAccessible(page, path);
  }
});
