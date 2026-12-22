import { expect, test } from "@playwright/test";

import { expectAccessible, signUpAndOpenNewGroup } from "./support";

test("sign up, create a group, see it in Groups, open Members, rename it", async ({ page }) => {
  await signUpAndOpenNewGroup(page, "พิม", "pim_groups");
  await expectAccessible(page, "new group");
  await page.getByRole("button", { name: "Create group" }).click();
  await expect(page.getByText("Please fill this in.")).toBeVisible();
  await page.getByLabel(/^Group name/).fill("แก๊งวันหยุด");
  await page.getByRole("radio", { name: "Blue" }).check({ force: true });
  await page.getByRole("button", { name: "Create group" }).click();

  await expect(page.getByRole("heading", { name: "แก๊งวันหยุด" })).toBeVisible();
  await expectAccessible(page, "group events");

  // Add an event from the group: the group is already picked, and it shows in the list.
  const groupUrl = page.url();
  await page.getByRole("link", { name: "Add an event" }).click();
  await page.getByRole("link", { name: "Cancel" }).click();
  await expect(page).toHaveURL(groupUrl);
  await page.getByRole("link", { name: "Add an event" }).click();
  await page.getByLabel(/^Title/).fill("Hotpot night");
  await page.getByRole("button", { name: "Save event" }).click();
  await expect(page.getByRole("heading", { name: "Hotpot night" })).toBeVisible();
  await page.goto(groupUrl);
  await expect(page.getByRole("link", { name: /Hotpot night.*by You/ })).toBeVisible();
  await expectAccessible(page, "group events list");
  await page.getByRole("link", { name: "Members" }).click();
  await expect(page.getByRole("heading", { name: "1 of 20 people" })).toBeVisible();
  await expect(page.getByText("You", { exact: true })).toBeVisible();
  await expect(page.getByText("Owner", { exact: true })).toBeVisible();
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
  await signUpAndOpenNewGroup(page, "มิว", "mew_conflict");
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

test("delete a group, read the archive, restore it, then leave as the last member", async ({
  page,
}) => {
  await signUpAndOpenNewGroup(page, "นุ๊ก", "nook_lifecycle");
  await page.getByLabel(/^Group name/).fill("Weekend crew");
  await page.getByRole("button", { name: "Create group" }).click();
  await page.getByRole("link", { name: "Members" }).click();

  await page.getByRole("button", { name: "Delete group" }).click();
  const confirm = page.getByRole("dialog").getByRole("button", { name: "Delete group" });
  await expect(confirm).toBeDisabled();
  await expectAccessible(page, "delete group sheet");
  await page.getByLabel("Confirm group name").fill("weekend crew");
  await expect(confirm).toBeDisabled();
  await page.getByLabel("Confirm group name").fill("Weekend crew");
  await confirm.click();
  await expect(page).toHaveURL("/groups");
  await expect(page.getByRole("link", { name: /Weekend crew/ })).toHaveCount(0);

  await page.goto("/settings/deleted-groups");
  await expectAccessible(page, "deleted groups");
  await page.getByRole("link", { name: /Weekend crew/ }).click();
  await expect(page.getByText(/This group was deleted/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Edit group" })).toHaveCount(0);
  await expectAccessible(page, "archived group");

  await page.getByRole("button", { name: "Restore group" }).click();
  await expect(page.getByText(/This group was deleted/)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Edit group" })).toBeVisible();

  await page.getByRole("link", { name: "Members" }).click();
  await page.getByRole("button", { name: "Leave group" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Leave group" }).click();
  await expect(page).toHaveURL("/groups");
  await expect(page.getByRole("link", { name: /Weekend crew/ })).toHaveCount(0);
  await page.goto("/settings/deleted-groups");
  await expect(page.getByRole("link", { name: /Weekend crew/ })).toBeVisible();
});
