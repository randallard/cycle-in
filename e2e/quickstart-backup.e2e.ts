// Story O7: the core QuickStart ends with K1's backup plan, once it has added something.
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { addThing } from "./walkthrough";

const card = (page: Page) => page.locator(".qs-card");
const heading = (page: Page) => card(page).getByRole("heading").first();
const choose = (page: Page, name: string) => card(page).getByRole("button", { name, exact: true }).click();

/** Background skipped, one thing added: the shortest walk that adds anything. */
async function walkAndAdd(page: Page, name: string): Promise<void> {
  await choose(page, "Skip");
  await choose(page, "Walk me through it");
  await addThing(page, name);
  await choose(page, "That's all for now");
}

test("Back up now from the last step: the file, then You're set up says so, and the board doesn't ask", async ({ page }, info) => {
  await page.clock.install({ time: new Date("2026-12-14T10:00:00") });
  await page.goto("./");
  await walkAndAdd(page, "Cello");
  await expect(heading(page)).toHaveText("Keep this safe");
  await expect(card(page).getByRole("radio", { name: /Email it to yourself/ })).toBeChecked();

  const saving = page.waitForEvent("download");
  await choose(page, "Back up now");
  const download = await saving;
  expect(download.suggestedFilename()).toBe("cycle-in-backup-2026-12-14.json");
  const path = info.outputPath("backup.json");
  await download.saveAs(path);
  expect(readFileSync(path, "utf8")).toContain('"Cello"');

  await expect(heading(page)).toHaveText("You're set up");
  await expect(card(page).locator(".qs-backed")).toContainText("Attach it to the email that just opened");
  await choose(page, "Go to my list");
  await expect(page.getByRole("link", { name: "Cello", exact: true })).toBeVisible();
  await expect(page.locator(".backup-choice")).toHaveCount(0);
  await expect(page.locator(".backup-due")).toHaveCount(0);
});

test("putting the share sheet away stays on the step and says so", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "canShare", { value: () => true });
    Object.defineProperty(navigator, "share", { value: () => Promise.reject(new DOMException("closed", "AbortError")) });
  });
  await page.goto("./");
  await walkAndAdd(page, "Cello");
  await choose(page, "Back up now");
  await expect(card(page).getByRole("alert")).toHaveText("No backup made. Back up now when you're ready, or choose Not now.");
  await expect(heading(page)).toHaveText("Keep this safe");
  await choose(page, "Not now");
  await expect(heading(page)).toHaveText("You're set up");
});

test("no backup step when a plan is already chosen", async ({ page }) => {
  await page.goto("./");
  await page.locator(".quickstart nav").getByRole("button", { name: "Close" }).click();

  // A plan chosen on the board (K1), then the QuickStart run again: it goes straight to You're set up.
  await page.evaluate(() => {
    localStorage.setItem("cycle-in.backup", JSON.stringify({ how: "folder", plan: "weekly" }));
  });
  await page.reload();
  await page.getByRole("button", { name: "Walk me through it" }).click();
  await walkAndAdd(page, "Piano");
  await expect(heading(page)).toHaveText("You're set up");
});
