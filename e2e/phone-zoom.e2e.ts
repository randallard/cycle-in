// Ryan's phone run (2026-12-17): tapping the Background dialog's link box zoomed the page on his
// iPhone and it stayed zoomed. iOS browsers zoom on focus when a field's text is under 16px. This
// opens every view with a field, at a phone's size with touch, and checks each visible field.
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { partOf } from "./partof";
import { openMore } from "./more";

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
  });
});

/** Every visible text field, menu and text area under 16px, as "where: font-size". */
async function smallFields(page: Page, where: string): Promise<string[]> {
  const sizes = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("input, select, textarea")]
      .filter((el) => !["checkbox", "radio", "file", "range", "hidden"].includes((el as HTMLInputElement).type))
      .filter((el) => el.offsetParent !== null)
      .map((el) => `${el.getAttribute("name") ?? el.tagName.toLowerCase()} ${getComputedStyle(el).fontSize}`)
  );
  return sizes.filter((s) => parseFloat(s.split(" ").pop() ?? "0") < 16).map((s) => `${where}: ${s}`);
}

test("no field is small enough to make a phone zoom in", async ({ page }) => {
  const small: string[] = [];
  await page.goto("./");
  await page.getByRole("button", { name: "Add item…" }).click();
  small.push(...(await smallFields(page, "add form")));
  const form = page.locator('form[data-form="add"]');
  await form.locator('input[name="name"]').fill("Walk the puppy");
  await partOf(form, "farm");
  await form.locator('button[type="submit"]').click();

  await page.getByRole("link", { name: "Walk the puppy" }).click();
  await page.getByRole("button", { name: "Log time…" }).first().click();
  small.push(...(await smallFields(page, "log time")));
  await page.getByRole("button", { name: "Change how often…" }).click();
  small.push(...(await smallFields(page, "cadence")));
  await page.getByRole("button", { name: "Change category…" }).click();
  small.push(...(await smallFields(page, "category")));
  await page.getByRole("button", { name: "Add check-in…" }).click();
  small.push(...(await smallFields(page, "check-in")));
  await page.getByRole("button", { name: "Create a post…" }).click();
  small.push(...(await smallFields(page, "publish")));

  await page.goto("./");
  await openMore(page);
  await page.getByRole("button", { name: "Background…" }).click();
  small.push(...(await smallFields(page, "background")));
  await page.keyboard.press("Escape");

  await page.goto("./#history");
  small.push(...(await smallFields(page, "history")));
  expect(small).toEqual([]);
});

// Ryan's phone run (2026-12-17, UAT finding 21): History's "show" menu took the width of its
// longest option, "category: Take Beatrice around the property", and ran off the screen's right.
test("History's filters fit a phone's width, with a long category name", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Add item…" }).click();
  const form = page.locator('form[data-form="add"]');
  await form.locator('input[name="name"]').fill("Take Beatrice around the property");
  await partOf(form, "Take Beatrice around the property");
  await form.locator('button[type="submit"]').click();
  await page.goto("./#history");
  const show = page.locator("#hist-focus");
  await expect(show).toBeVisible();
  const box = await show.boundingBox();
  const panel = await page.locator(".filters").boundingBox();
  if (box === null || panel === null) throw new Error("no box");
  expect(box.x + box.width).toBeLessThanOrEqual(panel.x + panel.width);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
