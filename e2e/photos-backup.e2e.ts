// Story M4: photos have their own backup file, apart from the event bundle; a device holds at most
// 35; and importing on another device asks about the style.
import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Browser, Page, TestInfo } from "@playwright/test";
import { openMore } from "./more";

const dialog = (page: Page) => page.locator("dialog.bgd");

/** A fresh device: its own storage, the QuickStart already put away. */
async function device(browser: Browser, info: TestInfo): Promise<Page> {
  // The project's own base address and colour scheme, so each device runs like the rest.
  const { baseURL, colorScheme } = info.project.use;
  const ctx = await browser.newContext({
    reducedMotion: "reduce",
    ...(baseURL !== undefined ? { baseURL } : {}),
    ...(colorScheme !== undefined ? { colorScheme } : {}),
  });
  await ctx.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
  });
  const page = await ctx.newPage();
  await page.goto("./");
  return page;
}

async function importFile(page: Page, path: string): Promise<void> {
  await page.locator("#import-file").setInputFiles(path);
}

test("photos backed up on one device come across to another, which is asked about the style", async ({ browser }, info) => {
  const a = await device(browser, info);
  await openMore(a);
  await a.getByRole("button", { name: "Background…" }).click();
  await dialog(a).locator('input[data-bg="upload"]').setInputFiles("public/backgrounds/animal-1.jpg");
  await expect(dialog(a).getByRole("heading", { name: /Your photos/ })).toContainText("(1 of 35)");
  await dialog(a).getByRole("button", { name: "Done" }).click();
  await dialog(a).locator('input[data-bg="upload"]').setInputFiles("public/backgrounds/garden-2.jpg");
  await dialog(a).getByRole("button", { name: "Done" }).click();
  await dialog(a).getByRole("radio", { name: /Window/ }).check();
  // The offer to back up appears once the photos change.
  await expect(dialog(a).getByText("Your photos changed. Back them up?")).toBeVisible();
  const { violations } = await new AxeBuilder({ page: a }).include("dialog.bgd").withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);

  const saving = a.waitForEvent("download");
  await dialog(a).getByRole("button", { name: "Back up photos" }).click();
  const download = await saving;
  expect(download.suggestedFilename()).toMatch(/^cycle-in-photos-\d{4}-\d{2}-\d{2}\.json$/);
  const path = info.outputPath("photos.json");
  await download.saveAs(path);
  await expect(dialog(a).getByRole("status")).toContainText(/Backed up 2 photos in one file \(\d+\.\d MB\)/);
  await expect(dialog(a).getByText("Your photos changed. Back them up?")).toBeHidden();
  const file: unknown = JSON.parse(readFileSync(path, "utf8"));
  expect(file).toMatchObject({ format: "cycle-in-photos", photosVersion: 1, style: "window" });

  // The data's own backup is unchanged: it carries no photos.
  await dialog(a).getByRole("button", { name: "Close" }).click();
  const events = a.waitForEvent("download");
  await openMore(a);
  await a.getByRole("button", { name: "Back up", exact: true }).click();
  await a.locator(".backup-choice").getByRole("button", { name: "Back up now" }).click();
  const evPath = info.outputPath("events.json");
  await (await events).saveAs(evPath);
  expect(readFileSync(evPath, "utf8")).not.toContain("jpeg");

  // Another device that has never chosen a style: the same Import button takes the photos file.
  const b = await device(browser, info);
  await importFile(b, path);
  await expect(dialog(b)).toBeVisible();
  await expect(dialog(b).getByRole("status")).toHaveText("Added 2 photos.");
  await expect(dialog(b).getByText("Your other device shows photos as window. How should this one show them?")).toBeVisible();
  await dialog(b).locator(".bgd-ask").getByRole("button", { name: "Window" }).click();
  await expect(dialog(b).getByRole("status")).toHaveText("This device shows photos as window.");
  await expect(b.locator("html")).toHaveAttribute("data-bg", "window");
  await expect(dialog(b).getByRole("heading", { name: /Your photos/ })).toContainText("(2 of 35)");
  // What came from a backup is backed up already: no offer to back it up again.
  await expect(dialog(b).getByText("Your photos changed. Back them up?")).toBeHidden();

  // Again: nothing added twice, and nothing to ask now that the styles match.
  await dialog(b).getByRole("button", { name: "Close" }).click();
  await importFile(b, path);
  await expect(dialog(b).getByRole("status")).toHaveText("No new photos. 2 were already here.");
  // On a busy device the last closing's event can come after the dialog is open again: it's ignored.
  await dialog(b).evaluate((d) => d.dispatchEvent(new Event("close")));
  await expect(dialog(b).getByRole("status")).toHaveText("No new photos. 2 were already here.");
  await expect(dialog(b).locator(".bgd-ask")).toHaveCount(0);

  // A device that chose otherwise is asked to keep its own or switch.
  const c = await device(browser, info);
  await openMore(c);
  await c.getByRole("button", { name: "Background…" }).click();
  await dialog(c).getByRole("radio", { name: /^None/ }).check();
  await dialog(c).locator('input[data-bg="upload"]').setInputFiles("public/backgrounds/sky-3.jpg");
  await dialog(c).getByRole("button", { name: "Done" }).click();
  await dialog(c).getByRole("button", { name: "Close" }).click();
  await importFile(c, path);
  await expect(dialog(c).getByText("Your other device shows photos as window; this one uses none.")).toBeVisible();
  // Its own photo isn't in the file, so it still wants backing up.
  await expect(dialog(c).getByText("Your photos changed. Back them up?")).toBeVisible();
  await dialog(c).getByRole("button", { name: "Keep none" }).click();
  await expect(c.locator("html")).not.toHaveAttribute("data-bg");

  // And the event bundle still imports through the same button.
  await dialog(c).getByRole("button", { name: "Close" }).click();
  await importFile(c, evPath);
  await expect(c.locator("#app p.status")).toContainText("imported");
});

test("a device holds at most 35 photos: import says what didn't fit, and adding one more is refused", async ({ browser }, info) => {
  const jpeg = readFileSync("public/backgrounds/thumbs/sky-4.jpg").toString("base64");
  const photos = Array.from({ length: 36 }, (_, i) => ({
    id: `photo-${String(i)}`,
    addedAt: "2026-12-13T12:00:00.000Z",
    width: 480,
    height: 272,
    subject: { x: 0.5, y: 0.5 },
    jpeg,
  }));
  const path = info.outputPath("36.json");
  const { writeFileSync } = await import("node:fs");
  writeFileSync(path, JSON.stringify({ format: "cycle-in-photos", photosVersion: 1, exportedAt: "x", style: "frost", photos }));

  const page = await device(browser, info);
  await importFile(page, path);
  await expect(dialog(page).getByRole("status")).toHaveText("Added 35 photos. 1 didn't fit: a device holds at most 35.", { timeout: 20_000 });
  await expect(dialog(page).getByRole("heading", { name: /Your photos/ })).toContainText("(35 of 35)");
  await dialog(page).locator('input[data-bg="upload"]').setInputFiles("public/backgrounds/animal-2.jpg");
  await expect(dialog(page).getByRole("status")).toHaveText("You have 35 photos. Remove one to add another.");
  await expect(dialog(page).getByRole("heading", { name: /Your photos/ })).toContainText("(35 of 35)");
});

test("a file that isn't a photos file this app reads says why, and adds nothing", async ({ browser }, info) => {
  const path = info.outputPath("newer.json");
  const { writeFileSync } = await import("node:fs");
  writeFileSync(path, JSON.stringify({ format: "cycle-in-photos", photosVersion: 9, photos: [] }));
  const page = await device(browser, info);
  await importFile(page, path);
  await expect(dialog(page).getByRole("status")).toContainText("from a newer cycle-in");
  await expect(page.locator("html")).not.toHaveAttribute("data-bg");
});
