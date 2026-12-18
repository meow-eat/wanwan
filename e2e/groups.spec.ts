import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

async function expectAccessible(page: Page, name: string) {
  await expect(page).toHaveTitle(/.+/);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(
    violations.map((v) => `${name}: ${v.id} ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
  ).toEqual([]);
}

test("sign up, create a group, see it in Groups, open Members, rename it", async ({ page }) => {
  await page.goto("/signup");
  await page.getByLabel("Nickname").fill("พิม");
  await page.getByLabel("Username").fill("pim_groups");
  await page.getByLabel(/^Password/).fill("password123");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.getByLabel("I saved my recovery code").check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("link", { name: /With friends or family/ }).click();

  await expect(page).toHaveURL("/groups/new");
  await expectAccessible(page, "new group");
  await page.getByRole("button", { name: "Create group" }).click();
  await expect(page.getByText("Please fill this in.")).toBeVisible();
  await page.getByLabel(/^Group name/).fill("แก๊งวันหยุด");
  await page.getByRole("radio", { name: "Blue" }).check({ force: true });
  await page.getByRole("button", { name: "Create group" }).click();

  await expect(page.getByRole("heading", { name: "แก๊งวันหยุด" })).toBeVisible();
  await expectAccessible(page, "group events");
  await page.getByRole("link", { name: "Members" }).click();
  await expect(page.getByRole("heading", { name: "1 of 20 people" })).toBeVisible();
  await expect(page.getByText("You · Owner")).toBeVisible();
  await expectAccessible(page, "group members");

  await page.getByRole("button", { name: "Edit group" }).click();
  await expect(page.getByRole("radio", { name: "Blue" })).toBeChecked();
  await page.getByLabel(/^Group name/).fill("Weekend crew");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: "Weekend crew" })).toBeVisible();

  await page.getByRole("link", { name: "Back" }).click();
  await expect(page.getByText("1 group", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /Weekend crew/ })).toBeVisible();
  await expectAccessible(page, "groups");
});

test("a stale rename is refused with a way to load the latest name", async ({ page, context }) => {
  await page.goto("/signup");
  await page.getByLabel("Nickname").fill("มิว");
  await page.getByLabel("Username").fill("mew_conflict");
  await page.getByLabel(/^Password/).fill("password123");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.getByLabel("I saved my recovery code").check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("link", { name: /With friends or family/ }).click();
  await page.getByLabel(/^Group name/).fill("Weekend crew");
  await page.getByRole("button", { name: "Create group" }).click();
  await expect(page.getByRole("heading", { name: "Weekend crew" })).toBeVisible();

  const other = await context.newPage();
  await other.goto(page.url());
  await other.getByRole("button", { name: "Edit group" }).click();
  await page.getByRole("button", { name: "Edit group" }).click();

  await page.getByLabel(/^Group name/).fill("Renamed in A");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: "Renamed in A" })).toBeVisible();

  await other.getByLabel(/^Group name/).fill("Renamed in B");
  await other.getByRole("button", { name: "Save" }).click();
  await expect(other.getByRole("dialog").getByRole("alert")).toHaveText(
    "This changed since you opened it.",
  );
  await other.getByRole("button", { name: "Load the latest" }).click();
  await expect(other.getByLabel(/^Group name/)).toHaveValue("Renamed in A");
  await expect(other.getByRole("dialog").getByRole("alert")).toHaveCount(0);
  await expectAccessible(other, "group conflict");
});
