// ADR-0019: axe against every view, in the states a person actually sees. Any WCAG 2.1 A/AA
// violation fails, with axe's own description of what and where.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { partOf } from "./partof";
import { nameAndPlace } from "./arrange";

// The QuickStart (O1) opens an empty cycle-in on its welcome. These tests start from the board.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
  });
});

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

async function expectNoViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  const summary = violations.map(
    (v) => `${v.id} (${v.impact ?? "?"}): ${v.help} — ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`
  );
  expect(summary).toEqual([]);
}

async function addItem(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: "Add item…" }).click();
  await page.locator('form[data-form="add"] input[name="name"]').fill(name);
  await partOf(page.locator('form[data-form="add"]'), "music");
  await page.locator('form[data-form="add"] button[type="submit"]').click();
  await expect(page.getByRole("link", { name })).toBeVisible();
}

test("the empty board", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByText("Nothing on your list yet")).toBeVisible();
  await expectNoViolations(page);
});

test("the add-item form", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Add item…" }).click();
  await expect(page.locator('form[data-form="add"]')).toBeVisible();
  await expectNoViolations(page);
});

test("the board with an item, and its verbs open", async ({ page }) => {
  await page.goto("./");
  await addItem(page, "Scales");
  await expectNoViolations(page);
  await page.locator('[data-action="toggle-verbs"]').first().click();
  await expectNoViolations(page);
});

test("an item's detail view", async ({ page }) => {
  await page.goto("./");
  await addItem(page, "Scales");
  await page.getByRole("link", { name: "Scales" }).click();
  await expect(page).toHaveURL(/#item\//);
  await expectNoViolations(page);
});

test("the history view", async ({ page }) => {
  await page.goto("./");
  await addItem(page, "Scales");
  await page.getByRole("link", { name: "History" }).click();
  await expect(page).toHaveURL(/#history/);
  await expectNoViolations(page);
});

// Story C2: a show's steps, one of them looping, with the loop form open on another.
test("an imported show's steps, with a loop set and the loop form open", async ({ page }) => {
  const step = (nodeId: string, title: string) => ({ nodeId, title, videoId: "AAAAAAAAAAA", start: 0, end: 30 });
  const events = [
    {
      id: "add",
      at: "2026-12-06T00:00:00.000Z",
      v: 1,
      kind: "item-added",
      item: {
        id: "cello",
        name: "Cello",
        category: "music",
        cadence: { kind: "daily" },
        bvSource: { showId: "cello", showTitle: "Cello", steps: [step("verse", "Verse"), step("chorus", "Chorus")] },
      },
    },
    {
      id: "loop",
      at: "2026-12-06T00:00:01.000Z",
      v: 1,
      kind: "loop-step-set",
      itemId: "cello",
      nodeId: "chorus",
      playerUrl: "https://example.com/player.html?config=live/cello.json",
    },
  ];
  page.on("dialog", (d) => void d.accept());
  await page.goto("./");
  await page.locator("#import-file").setInputFiles({
    name: "cello.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({ format: "cycle-in-events", bundleVersion: 1, exportedAt: "2026-12-06T00:00:00.000Z", events })
    ),
  });
  await page.getByRole("link", { name: "Cello" }).click();
  await page.getByRole("button", { name: "loop this step: Verse" }).click();
  await expect(page.locator('form[data-form="loop"]')).toBeVisible();
  await expectNoViolations(page);
});

// Story B2 (ADR-0025): a category's focus page with its label, parent and name form.
test("a category's focus page, labeled an effort with another under it", async ({ page }) => {
  await page.goto("./");
  await addItem(page, "Scales");
  await page.goto("./#focus/music");
  const arrange = await nameAndPlace(page);
  await arrange.getByRole("radio", { name: /effort/i }).check();
  await arrange.getByRole("button", { name: "Save" }).click();
  await expect(page.locator(".category > header .chip.kind")).toHaveText("effort");
  await expectNoViolations(page);
});
