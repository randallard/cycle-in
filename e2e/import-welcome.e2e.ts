// Story W15: an empty cycle-in offers bringing a backup in beside starting fresh.
import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { openMore } from "./more";

const card = (page: Page) => page.locator(".qs-card");
const status = (page: Page) => page.locator("#app p.status");
const picker = (page: Page) => card(page).getByLabel("Import my backup");
const event = (id: string, name: string) => ({
  id, at: "2026-12-01T10:00:00.000Z", v: 1, kind: "item-added",
  item: { id: `item-${id}`, name, category: "Music", cadence: { kind: "daily" } },
});
const file = (name: string, body: unknown) => ({ name, mimeType: "application/json", buffer: Buffer.from(typeof body === "string" ? body : JSON.stringify(body)) });
const DATA = file("cycle-in-backup-2026-12-01.json", { format: "cycle-in-events", bundleVersion: 1, exportedAt: "2026-12-01T10:00:00.000Z", events: [event("a", "Cello")] });
const PHOTOS = file("cycle-in-photos-2026-12-01.json", {
  format: "cycle-in-photos", photosVersion: 1, exportedAt: "2026-12-01T10:00:00.000Z",
  photos: [{ id: "p1", addedAt: "2026-12-01T10:00:00.000Z", width: 1920, height: 1280, subject: { x: 0.5, y: 0.5 }, jpeg: readFileSync("public/backgrounds/animal-3.jpg").toString("base64") }],
});

async function noViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

test("both files at once, whichever order: the data, then the photos, and no more welcome", async ({ page }) => {
  await page.goto("./");
  await expect(card(page)).toContainText("Already use cycle-in?");
  await noViolations(page);
  await picker(page).setInputFiles([PHOTOS, DATA]);
  const dialog = page.locator("dialog.bgd");
  await expect(dialog).toContainText("Added 1 photo.");
  await dialog.getByRole("button", { name: "Close" }).last().click();
  await expect(page.getByRole("link", { name: "Cello", exact: true })).toBeVisible();
  await expect(status(page)).toHaveText("imported 1 new of 1 in the backup");
  await page.reload();
  await expect(page.getByRole("link", { name: "Cello", exact: true })).toBeVisible();
  await expect(card(page)).toHaveCount(0);
});

test("bringing a backup in doesn't ask for a backup, until something changes on another day", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-20T10:00:00") });
  await page.goto("./");
  await picker(page).setInputFiles(DATA);
  await expect(page.getByRole("link", { name: "Cello", exact: true })).toBeVisible();
  const ask = page.locator(".backup-choice");
  await expect(ask).toHaveCount(0);
  await page.clock.setFixedTime(new Date("2026-12-21T10:00:00"));
  await page.reload();
  await expect(page.getByRole("link", { name: "Cello", exact: true })).toBeVisible();
  await expect(ask).toHaveCount(0);
  await page.getByRole("button", { name: "Done", exact: true }).first().click();
  await expect(ask.getByRole("heading")).toHaveText("Keep this safe");
});

test("only the data, after skipping the background: the status says photos are a file of their own", async ({ page }) => {
  await page.goto("./");
  await card(page).getByRole("button", { name: "Skip", exact: true }).click();
  await noViolations(page);
  await picker(page).setInputFiles(DATA);
  await expect(page.getByRole("link", { name: "Cello", exact: true })).toBeVisible();
  await expect(status(page)).toHaveText("imported 1 new of 1 in the backup. If you have a photos file too, choose Import backup… again.");
});

test("a file that isn't a backup says so and stays on the welcome; one good file still goes in", async ({ page }) => {
  await page.goto("./");
  await picker(page).setInputFiles(file("notes.json", "not json"));
  await expect(card(page).getByRole("alert")).toContainText("import failed");
  await expect(picker(page)).toBeVisible();
  await picker(page).setInputFiles([file("notes.json", "not json"), DATA]);
  await expect(page.getByRole("link", { name: "Cello", exact: true })).toBeVisible();
  await expect(status(page)).toContainText("notes.json: import failed");
});

test("with something here already, the QuickStart doesn't offer it", async ({ page }) => {
  await page.goto("./");
  await picker(page).setInputFiles(DATA);
  await openMore(page);
  await page.locator(".top nav").getByRole("button", { name: "QuickStart" }).click();
  await expect(card(page)).toBeVisible();
  await expect(card(page).getByText("Already use cycle-in?")).toHaveCount(0);
});
