// Story T1 (ADR-0028, ADR-0045): a plain Done logs 5 minutes to the item's category, or the time
// since an open Start; the ▾ beside Done chooses
// the time: since Start, an amount, no time, or other.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { partOf } from "./partof";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
  });
});

async function add(page: Page, name: string, category: string): Promise<void> {
  await page.getByRole("button", { name: "Add item…" }).click();
  const form = page.locator('form[data-form="add"]');
  await form.locator('input[name="name"]').fill(name);
  await partOf(form, category);
  await form.locator('button[type="submit"]').click();
}

/** The category panel's "today" minutes. */
const today = (page: Page, category: string) =>
  page.locator(`section.panel:has(h2:text-is("${category}")) .stats li`).first().locator(".v");

test("Done logs five minutes, the menu chooses the time, and logged time isn't counted twice", async ({ page }) => {
  await page.goto("./");
  await add(page, "Water the plants", "home");
  await add(page, "Sweep", "home");
  await add(page, "Scales", "music");
  await add(page, "Stretch", "health");

  // A plain Done: 5 minutes to home.
  await page.locator("li.item", { hasText: "Water the plants" }).getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.getByText(/done · 5m to home/)).toBeVisible();
  await expect(today(page, "home")).toHaveText("5m");

  // The menu: 30 minutes for Sweep.
  await page.getByRole("button", { name: "Choose how long Sweep took" }).click();
  await expect(page.getByRole("group", { name: "How long Sweep took" })).toBeVisible();
  await expectNoViolations(page);
  await page.getByRole("group", { name: "How long Sweep took" }).getByRole("button", { name: "30m" }).click();
  await expect(today(page, "home")).toHaveText("35m");

  // No time.
  await page.getByRole("button", { name: "Choose how long Scales took" }).click();
  await page.getByRole("button", { name: "no time" }).click();
  await expect(page.getByText(/done, no time logged/)).toBeVisible();
  await expect(today(page, "music")).toHaveText("0m");

  // Start, then the menu offers "since Start"; other… takes any minutes.
  await page.getByRole("link", { name: "Stretch" }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.getByRole("button", { name: "Choose how long Stretch took" }).click();
  await expect(page.getByRole("button", { name: /since Start · 1m/ })).toBeVisible();
  await page.getByRole("button", { name: "other…" }).click();
  await page.locator('form[data-form="done-other"] input[name="minutes"]').fill("12");
  await page.locator('form[data-form="done-other"]').getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.getByText(/done · 12m to health/)).toBeVisible();
  // The Done is one visit, with its range, not two.
  await expect(page.locator("ul.detlog.visits > li")).toHaveCount(1);
});

test("a plain Done after Log time… adds nothing more", async ({ page }) => {
  await page.goto("./");
  await add(page, "Practice", "music");
  const row = page.locator("li.item", { hasText: "Practice" });
  await row.getByRole("button", { name: "More actions for Practice" }).click();
  await page.getByRole("button", { name: "Log time…" }).first().click();
  await page.locator('form[data-form="log"] input[name="minutes"]').fill("20");
  await page.locator('form[data-form="log"]').getByRole("button", { name: "Save log" }).click();
  await row.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.getByText(/done · 20m already logged today/)).toBeVisible();
  await expect(today(page, "music")).toHaveText("20m");
});

// ADR-0045: a plain Done after Start ends it, logging the time since; and Done says so on itself,
// since the status line can be off screen on a phone.
test("a plain Done after Start logs the time since it, and the button shows a tick for a moment", async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 17, 12, 39) });
  await page.goto("./");
  await add(page, "Take Beatrice around", "farm");
  await page.getByRole("link", { name: "Take Beatrice around" }).click();
  await expect(page.locator(".item-detail .detname")).toContainText("Take Beatrice around");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.clock.fastForward("35:00");
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.getByRole("button", { name: "Done ✓", exact: true })).toBeVisible();
  await expect(page.getByText(/done · 35m since Start to farm/)).toBeVisible();
  await expect(page.locator("ul.detlog").first()).toContainText("35m");
  await page.clock.fastForward(2000);
  await expect(page.getByRole("button", { name: "Done", exact: true })).toBeVisible();
  // A second Done has no open Start: nothing more is logged.
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.getByText(/done · 35m already logged today/)).toBeVisible();
});

async function expectNoViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

// The tick's end once drew the whole page again, which wiped a form typed into just after a Done.
test("what's typed right after a Done is kept when its tick ends", async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 18, 12, 0) });
  await page.goto("./");
  await add(page, "Take Beatrice around", "farm");
  await page.getByRole("link", { name: "Take Beatrice around" }).click();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.getByRole("button", { name: "Done ✓", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Log time…" }).click();
  const note = page.locator('form[data-form="checkin"] input[name="notes"]');
  await note.fill("she found the creek");
  await page.clock.fastForward(2000);
  await expect(page.getByRole("button", { name: "Done", exact: true })).toBeVisible();
  await expect(note).toHaveValue("she found the creek");
});

// Story T6, from Ryan's phone run (UAT finding 6): once an item is done it leaves the focus page's
// list ("Caught up here for now"), so the focus page keeps a "Done today" list, linked to each item.
test("the focus page keeps today's done items, linked, with their time", async ({ page }) => {
  await page.goto("./");
  await add(page, "Walk the puppy", "farm");
  await add(page, "Feed the chickens", "farm");
  await page.goto("./#focus/farm");
  const panel = page.locator('section.panel:has(h2:text-is("farm"))');
  await expect(panel.locator(".donetoday")).toHaveCount(0);
  await panel.locator("li.item", { hasText: "Walk the puppy" }).getByRole("button", { name: "Done", exact: true }).click();
  const done = panel.locator(".donetoday");
  await expect(done.getByRole("heading", { name: "Done today" })).toBeVisible();
  await expect(done.getByRole("listitem")).toHaveText([/Walk the puppy\s+5m ›/]);
  // Still on the list: the one not done.
  await expect(panel.locator("li.item", { hasText: "Feed the chickens" })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  await done.getByRole("link", { name: /^Walk the puppy/ }).click();
  await expect(page).toHaveURL(/#item\//);
  // Not on the board's panels: only the focus page.
  await page.goto("./");
  await expect(page.locator(".donetoday")).toHaveCount(0);
});
