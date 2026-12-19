// Story O7: the core QuickStart ends with K1's backup plan, once it has added something.
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const card = (page: Page) => page.locator(".qs-card");
const heading = (page: Page) => card(page).getByRole("heading").first();
const choose = (page: Page, name: string) => card(page).getByRole("button", { name, exact: true }).click();

/** Background skipped, a skill named, nothing else: the shortest walk that adds an item. */
async function walkToReview(page: Page, skill: string | undefined): Promise<void> {
  await choose(page, "Skip");
  await choose(page, "Walk me through it");
  if (skill === undefined) await choose(page, "Not right now");
  else {
    await card(page).getByLabel("Skill").fill(skill);
    await choose(page, "Next");
    await choose(page, "Skip for now");
    await choose(page, `Just ${skill}`);
    await choose(page, "Every day");
  }
  await choose(page, "Not yet");
}

test("Back up now from the last step: the file, then You're set up says so, and the board doesn't ask", async ({ page }, info) => {
  await page.clock.install({ time: new Date("2026-12-14T10:00:00") });
  await page.goto("./");
  await walkToReview(page, "Cello");
  await choose(page, "Add these");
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
  await walkToReview(page, "Cello");
  await choose(page, "Add these");
  await choose(page, "Back up now");
  await expect(card(page).getByRole("alert")).toHaveText("No backup made. Back up now when you're ready, or choose Not now.");
  await expect(heading(page)).toHaveText("Keep this safe");
  await choose(page, "Not now");
  await expect(heading(page)).toHaveText("You're set up");
});

test("no backup step when nothing was added, or when a plan is already chosen", async ({ page }) => {
  await page.goto("./");
  await walkToReview(page, undefined);
  await expect(heading(page)).toHaveText("Nothing to add yet");
  await choose(page, "Done");
  await expect(heading(page)).toHaveText("All set");
  await choose(page, "Go to my list");

  // A plan chosen on the board (K1), then the QuickStart run again: it goes straight to You're set up.
  await page.evaluate(() => {
    localStorage.setItem("cycle-in.backup", JSON.stringify({ how: "folder", plan: "weekly" }));
  });
  await page.reload();
  await page.getByRole("button", { name: "Walk me through it" }).click();
  await walkToReview(page, "Piano");
  await choose(page, "Add these");
  await expect(heading(page)).toHaveText("You're set up");
});
