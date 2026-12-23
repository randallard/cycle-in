// Story K1: choose a backup plan after your first progress; the board says when one is due. K2's
// help page is linked from the question.
import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { partOf } from "./partof";
import { openMore } from "./more";

const choice = (page: Page) => page.locator(".backup-choice");
const due = (page: Page) => page.locator(".backup-due");
const status = (page: Page) => page.locator("#app p.status");

async function addItem(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: "Add item…" }).click();
  await page.locator('form[data-form="add"] input[name="name"]').fill(name);
  await partOf(page.locator('form[data-form="add"]'), "Pets");
  await page.locator('form[data-form="add"] button[type="submit"]').click();
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
  });
});

test("no question before there's anything to lose; Not now puts it off until tomorrow", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-13T10:00:00") });
  await page.goto("./");
  await expect(choice(page)).toHaveCount(0);

  await addItem(page, "Walk the dogs");
  await expect(choice(page).getByRole("heading")).toHaveText("Keep this safe");
  await expect(choice(page).getByRole("radio", { name: /Email it to yourself \(recommended\)/ })).toBeChecked();
  await expect(choice(page).getByRole("radio", { name: /Once a day \(recommended\)/ })).toBeChecked();
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);

  await choice(page).getByRole("button", { name: "Not now" }).click();
  await expect(choice(page)).toHaveCount(0);
  await expect(status(page)).toContainText("ask again tomorrow");
  await page.reload();
  await expect(choice(page)).toHaveCount(0);

  await page.clock.setSystemTime(new Date("2026-12-14T09:00:00"));
  await page.reload();
  await expect(choice(page).getByRole("heading")).toHaveText("Keep this safe");
});

test("email to yourself, once a day: the file and an email draft, then the board asks again the next day", async ({ page }, info) => {
  await page.clock.install({ time: new Date("2026-12-13T10:00:00") });
  await page.goto("./");
  await addItem(page, "Walk the dogs");

  const saving = page.waitForEvent("download");
  await choice(page).getByRole("button", { name: "Back up now" }).click();
  const download = await saving;
  expect(download.suggestedFilename()).toBe("cycle-in-backup-2026-12-13.json");
  const path = info.outputPath("backup.json");
  await download.saveAs(path);
  expect(JSON.parse(readFileSync(path, "utf8"))).toMatchObject({ format: "cycle-in-events" });
  await expect(status(page)).toContainText("Attach it to the email that just opened");
  await expect(choice(page)).toHaveCount(0);
  await expect(due(page)).toHaveCount(0);

  // More progress the same day: the daily plan doesn't ask yet.
  await addItem(page, "Brush the cat");
  // Wait for it to show: the board re-renders only once the event is stored, so the reload below
  // can't race the write.
  await expect(page.getByText("Brush the cat").first()).toBeVisible();
  await expect(due(page)).toHaveCount(0);

  // The next day it does, saying how much changed.
  await page.clock.setSystemTime(new Date("2026-12-14T08:00:00"));
  await page.reload();
  await expect(due(page)).toContainText("1 change since your last backup");
  // The plan can be changed from there; it opens on what was chosen, and links K2's help.
  await due(page).getByRole("button", { name: "Change plan" }).click();
  await expect(choice(page).getByRole("heading")).toHaveText("Your backup plan");
  await expect(choice(page).getByRole("link", { name: "Filing backups in your email" })).toHaveAttribute("href", /backup-help\.html$/);
  await choice(page).getByRole("radio", { name: /Once a week/ }).check();
  await choice(page).getByRole("button", { name: "Cancel" }).click();
  await expect(choice(page)).toHaveCount(0);
  const again = page.waitForEvent("download");
  await due(page).getByRole("button", { name: "Back up now" }).click();
  expect((await again).suggestedFilename()).toBe("cycle-in-backup-2026-12-14.json");
  await expect(due(page)).toHaveCount(0);
});

test("where the device can share files, the share sheet takes it; putting it away makes no backup", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { shared: string[]; refuse: boolean };
    w.shared = [];
    w.refuse = false;
    Object.defineProperty(navigator, "canShare", { value: () => true });
    Object.defineProperty(navigator, "share", {
      value: (d: { files: File[]; title: string }) => {
        if (w.refuse) return Promise.reject(new DOMException("closed", "AbortError"));
        w.shared.push(`${d.title} | ${d.files.map((f) => f.name).join(",")}`);
        return Promise.resolve();
      },
    });
  });
  await page.goto("./");
  await addItem(page, "Walk the dogs");
  await choice(page).getByRole("radio", { name: /Save it to a folder you sync/ }).check();
  await choice(page).getByRole("radio", { name: /After every 10 changes/ }).check();
  await page.evaluate(() => {
    (window as unknown as { refuse: boolean }).refuse = true;
  });
  await choice(page).getByRole("button", { name: "Back up now" }).click();
  await expect(status(page)).toHaveText("No backup made. Back up whenever you're ready.");

  await page.evaluate(() => {
    (window as unknown as { refuse: boolean }).refuse = false;
  });
  await openMore(page);
  await page.getByRole("button", { name: "Back up", exact: true }).click();
  await expect(status(page)).toContainText("Backed up.");
  const shared = await page.evaluate(() => (window as unknown as { shared: string[] }).shared);
  expect(shared).toHaveLength(1);
  expect(shared[0]).toMatch(/^cycle-in backup \d{4}-\d{2}-\d{2} \| cycle-in-backup-\d{4}-\d{2}-\d{2}\.json$/);
});

test("the help page for filing backups in email is there and accessible", async ({ page }) => {
  await page.goto("./backup-help.html");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Filing cycle-in backups in your email");
  for (const h of ["Gmail", "Outlook (Outlook.com, Hotmail)", "iCloud Mail"]) {
    await expect(page.getByRole("heading", { name: h })).toBeVisible();
  }
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
});
