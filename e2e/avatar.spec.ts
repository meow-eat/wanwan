import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import sharp from "sharp";

declare global {
  interface Window {
    __sentSide?: number;
  }
}

async function signUp(page: Page, username: string) {
  await page.goto("/signup");
  await page.getByLabel("Nickname").fill("พิม");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel(/^Password/).fill("password123");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.getByLabel("I saved my recovery code").check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("link", { name: /Just for me/ }).click();
}

test("choose, crop and upload a profile photo, then replace and remove it", async ({ page }) => {
  await signUp(page, "pim_photo");
  // Records the longer side of the photo that the page uploads.
  await page.addInitScript(() => {
    const send = window.fetch;
    window.fetch = async (input, init) => {
      const file = init?.body instanceof FormData ? init.body.get("file") : null;
      if (file instanceof Blob) {
        const bitmap = await createImageBitmap(file);
        window.__sentSide = Math.max(bitmap.width, bitmap.height);
      }
      return send(input, init);
    };
  });
  await page.goto("/settings/profile");
  const avatarImage = page.locator('img[src^="/api/users/"]');
  await expect(avatarImage).toHaveCount(0);
  const profile = await new AxeBuilder({ page }).analyze();
  expect(profile.violations.map((v) => v.id)).toEqual([]);

  // A large photo with some detail, so the shrink step has real work to do.
  const photo = await sharp({
    create: { width: 3600, height: 2400, channels: 3, background: "teal" },
  })
    .jpeg()
    .toBuffer();
  const picker = page.locator('input[type="file"]').first();

  const notAPhoto = {
    name: "menu.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.7"),
  };
  await picker.setInputFiles(notAPhoto);
  await expect(page.getByRole("alert").filter({ hasText: "not a photo" })).toBeVisible();

  await picker.setInputFiles({ name: "big.jpg", mimeType: "image/jpeg", buffer: photo });
  await expect(page.getByRole("dialog", { name: "Crop your photo" })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await page.getByRole("button", { name: "Use photo" }).click();
  // The browser shrinks before sending: the JPEG in the form is at most about 2,000 px.
  await expect.poll(() => page.evaluate(() => window.__sentSide)).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.__sentSide)).toBeLessThanOrEqual(2000);

  await expect(avatarImage).toHaveCount(1);
  const src = await avatarImage.getAttribute("src");
  const response = await page.request.get(src!);
  expect(response.headers()["content-type"]).toBe("image/webp");

  await page.goto("/settings");
  await expect(avatarImage).toHaveCount(1);

  await page.goto("/settings/profile");
  await page.getByRole("button", { name: "Remove photo" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Remove photo" }).click();
  await expect(avatarImage).toHaveCount(0);
  expect((await page.request.get(src!)).status()).toBe(404);
});
