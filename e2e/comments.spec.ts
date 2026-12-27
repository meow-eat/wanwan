import { expect, test } from "@playwright/test";

import { expectAccessible, openSharedEvent } from "./support";

test("two members talk under an event and delete only their own words", async ({
  page,
  browser,
}) => {
  const { friend, context, eventPath } = await openSharedEvent(
    page,
    browser,
    {
      owner: { nickname: "พิม", username: "pim_talk" },
      friend: { nickname: "นุ๊ก", username: "nook_talk" },
    },
    { title: "Hotpot", startDate: "2027-03-05" },
  );
  const send = async (who: typeof page, text: string) => {
    const box = who.getByRole("textbox", { name: "Write a comment" });
    await box.fill(text);
    await who.getByRole("button", { name: "Send" }).click();
    await expect(box).toHaveValue("");
  };

  await page.goto(eventPath);
  await expect(page.getByText("No comments yet.")).toBeVisible();
  await send(page, "จองโต๊ะ 6 คนนะ");

  await friend.goto(eventPath);
  await expect(friend.getByText("จองโต๊ะ 6 คนนะ")).toBeVisible();
  await expect(friend.getByRole("button", { name: "Delete comment" })).toHaveCount(0);
  await send(friend, "Can we move to 19:30?");
  await expect(friend.getByRole("heading", { name: "Comments · 2" })).toBeVisible();
  await expectAccessible(friend, "event with comments");

  await friend.getByRole("button", { name: "Delete comment" }).click();
  const sheet = friend.getByRole("dialog");
  await expectAccessible(friend, "delete comment sheet");
  await sheet.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(friend.getByText("Can we move to 19:30?")).toHaveCount(0);
  await expect(friend.getByRole("heading", { name: "Comments · 1" })).toBeVisible();
  await context.close();
});
