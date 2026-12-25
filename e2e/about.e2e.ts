// Story W9: the page that says what cycle-in is, for someone who has never seen it.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("one main button opens cycle-in, and the page is accessible with its picture showing", async ({ page }) => {
  await page.goto("./about.html");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("More of what matters, doing it all, one bit at a time");
  const picture = page.getByRole("img");
  await expect(picture).toBeVisible();
  expect(await picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(780);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  // Nothing wider than the screen.
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  await page.getByRole("link", { name: "Open cycle-in" }).click();
  await expect(page).toHaveURL(/\/cycle-in\/$/);
  await expect(page.locator(".qs-card")).toBeVisible();
});

test("it runs no scripts, and a link to it has a picture that's there", async ({ page, request }) => {
  await page.goto("./about.html");
  const policy = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
  expect(policy).toContain("default-src 'none'");
  expect(policy).not.toContain("script-src");
  const picture = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(picture).toMatch(/^https:\/\/.*\/cycle-in\/about\/link\.jpg$/);
  const got = await request.get("./about/link.jpg");
  expect(got.headers()["content-type"]).toBe("image/jpeg");
});

test("where your things are kept opens from it, and it opens from the app's footer", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
  });
  await page.goto("./about.html");
  await page.getByRole("link", { name: "Where your things are kept" }).click();
  await expect(page.getByRole("heading", { name: "Where your things are kept" })).toBeVisible();
  await page.goto("./");
  await page.getByRole("link", { name: "About", exact: true }).click();
  await expect(page).toHaveURL(/about\.html$/);
});
