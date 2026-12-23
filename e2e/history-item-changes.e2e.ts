// Story T4 (ADR-0033, ADR-0034): History's master log lists what happened to items beside the time
// logged; a Done with its minutes is one row; Everything / Time only / Item changes filter it.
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

async function expectNoViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

// Entry rows only, not a box opened under one (a post being written, or ADR-0070's edit box).
const rows = (page: Page) => page.locator('section[aria-label="Log entries"] tbody tr:not(.postrow)');

test("History lists item changes, a Done with its minutes as one row, and filters them", async ({ page }) => {
  await page.goto("./");
  await add(page, "Sweep", "home");
  await add(page, "Old chore", "home");

  // A plain Done (5m), and an archive.
  await page.locator("li.item", { hasText: "Sweep" }).getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.getByText(/done · 5m to home/)).toBeVisible();
  await page.getByRole("link", { name: "Old chore" }).click();
  await page.getByRole("button", { name: "Archive" }).click();
  await expect(page.getByText(/archived "Old chore"/)).toBeVisible();

  await page.getByRole("link", { name: "← board" }).click();
  await page.getByRole("link", { name: "History" }).click();
  // Everything: two added, one done (with its 5m, not a second row), one archived.
  await expect(rows(page)).toHaveCount(4);
  const doneRow = rows(page).filter({ hasText: "done" });
  await expect(doneRow).toHaveCount(1);
  await expect(doneRow).toContainText("5m");
  const archived = rows(page).filter({ hasText: "archived" });
  await expect(archived.getByRole("link", { name: "Old chore" })).toHaveAttribute("href", /#item\//);
  await expectNoViolations(page);

  // Time only: today's list, the 5m as a time entry.
  await page.getByRole("button", { name: "Time only" }).click();
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page)).toContainText("Sweep");
  await expect(rows(page)).toContainText("5m");

  // Item changes: no time rows.
  await page.getByRole("button", { name: "Item changes" }).click();
  await expect(rows(page)).toHaveCount(4);
  await expect(page.getByRole("button", { name: "Item changes" })).toHaveAttribute("aria-pressed", "true");

  // The archived item's page is reachable from its row.
  await archived.getByRole("link", { name: "Old chore" }).click();
  await expect(page.getByRole("button", { name: "Unarchive" })).toBeVisible();
});

test("an undone Done leaves no row in History", async ({ page }) => {
  await page.goto("./");
  await add(page, "Sweep", "home");
  await page.locator("li.item", { hasText: "Sweep" }).getByRole("button", { name: "Done", exact: true }).click();
  await page.getByRole("button", { name: "Undo: put back Sweep" }).click();
  await expect(page.getByText(/put back "Sweep"/)).toBeVisible();
  await page.getByRole("link", { name: "History" }).click();
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page)).toContainText("Added");
});

// Ryan's phone run (2026-12-17): a tap anywhere on an item's row opens the item, not only its name.
test("a tap anywhere on an item's row in History opens the item", async ({ page }) => {
  await page.goto("./");
  await add(page, "Walk the puppy", "farm");
  await page.locator("li.item", { hasText: "Walk the puppy" }).getByRole("button", { name: "Done", exact: true }).click();
  await page.getByRole("link", { name: "History" }).click();
  // The category cell of the done row: no link there.
  await rows(page).filter({ hasText: "done" }).locator("td").nth(2).click();
  await expect(page).toHaveURL(/#item\//);
  await expect(page.locator(".detail .detname")).toContainText("Walk the puppy");
  // A time entry's row too.
  await page.goBack();
  await page.getByRole("button", { name: "Time only" }).click();
  await rows(page).first().locator("td").first().click();
  await expect(page.locator(".detail .detname")).toContainText("Walk the puppy");
});

// Story T5 (ADR-0047), from Ryan's phone run: an accidental second Done can be removed from History
// later, with one step to confirm, and takes back exactly what it wrote. ADR-0070: the gear turns on
// Fix entries, which puts Edit… on each row; a Done's box holds Remove this Done….
test("a Done can be removed from History, after the fact, with a step to confirm", async ({ page }) => {
  await page.goto("./");
  await add(page, "Take Beatrice around", "farm");
  await page.getByRole("link", { name: "Take Beatrice around" }).click();
  const done = page.locator(".detail").getByRole("button", { name: /^Done/ }).first();
  await done.click();
  await expect(page.getByText(/done · 5m to farm/)).toBeVisible();
  // The double tap: a second Done, which logs nothing more.
  await done.click();
  await expect(page.getByText(/5m already logged today/)).toBeVisible();

  await page.goto("./#history");
  await page.getByRole("button", { name: "Item changes" }).click();
  await expect(rows(page).filter({ hasText: "done" })).toHaveCount(2);
  // The rows stay clean until Fix entries is chosen from the Entries gear (ADR-0047, ADR-0070).
  const editButtons = page.getByRole("button", { name: /^Edit Take Beatrice around's Done on/ });
  await expect(editButtons).toHaveCount(0);
  const gear = page.getByRole("button", { name: "Entries options" });
  await gear.click();
  await expect(gear).toHaveAttribute("aria-expanded", "true");
  await expectNoViolations(page);
  await page.getByRole("button", { name: "Fix entries…" }).click();
  await expect(gear).toHaveAttribute("aria-expanded", "false");
  // Newest first: the second Done, with no minutes. Its box removes it, asking first; Keep leaves it.
  await expect(editButtons).toHaveCount(2);
  await editButtons.first().click();
  await expect(page.getByText(/^Done on .*, with no time logged\.$/)).toBeVisible();
  await page.getByRole("button", { name: /^Remove Take Beatrice around's Done on/ }).click();
  await expect(page.getByRole("group", { name: "Remove this Done?" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Keep", exact: true })).toBeFocused();
  await expectNoViolations(page);
  await page.getByRole("button", { name: "Keep", exact: true }).click();
  await expect(rows(page).filter({ hasText: "done" })).toHaveCount(2);

  await page.getByRole("button", { name: /^Remove Take Beatrice around's Done on/ }).click();
  await page.getByRole("group", { name: "Remove this Done?" }).getByRole("button", { name: "Remove", exact: true }).click();
  await expect(page.getByText(/removed "Take Beatrice around" done on/)).toBeVisible();
  await expect(rows(page).filter({ hasText: "done" })).toHaveCount(1);
  // The first Done logged 5m: its box edits them, with no day, and still offers Remove this Done….
  await editButtons.first().click();
  await expect(page.locator('form[data-form="edit-entry"] input[name="minutes"]')).toHaveValue("5");
  await expect(page.locator('form[data-form="edit-entry"] input[name="day"]')).toHaveCount(0);
  await expect(page.getByText(/^Remove this Done…$/)).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  // Finished puts the rows back to clean.
  await page.getByRole("button", { name: "Finished", exact: true }).click();
  await expect(editButtons).toHaveCount(0);
  // The first Done keeps its 5 minutes; after a reload too.
  await page.reload();
  await page.getByRole("button", { name: "Item changes" }).click();
  await expect(rows(page).filter({ hasText: "done" })).toHaveCount(1);
  await expect(rows(page).filter({ hasText: "done" })).toContainText("5m");
});

// ADR-0070: a time entry is fixed from History too, in the same box an item's log uses, with
// Remove entry set apart from Save.
test("a time entry is edited from History with Fix entries", async ({ page }) => {
  await page.goto("./");
  await add(page, "Sweep", "home");
  await page.locator("li.item", { hasText: "Sweep" }).getByRole("button", { name: "Done", exact: true }).click();
  await page.goto("./#history");
  await page.getByRole("button", { name: "Time only" }).click();
  await page.getByRole("button", { name: "Entries options" }).click();
  await page.getByRole("button", { name: "Fix entries…" }).click();
  // Time only stays: fixing works on any list.
  await expect(page.getByRole("button", { name: "Time only" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: /^Edit Sweep's 5m on / }).click();
  const box = page.locator('form[data-form="edit-entry"]');
  await expect(box.locator('input[name="minutes"]')).toBeFocused();
  await expect(box.getByRole("button", { name: "Remove entry" })).toBeVisible();
  await expectNoViolations(page);
  await box.locator('input[name="minutes"]').fill("20");
  await box.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(/^home: 5m → 20m on /)).toBeVisible();
  await expect(rows(page).first()).toContainText("20m");
  await expect(rows(page).first()).toContainText("(was 5m)");
});

// Ryan's phone run (UAT finding 12): three "Take Beatrice…" rows looked like repeats. Each row now
// says what happened, first, with the time of day; on a phone the row stacks, the minutes stay on
// screen, and empty sub-category and tags take no room.
test("each History row says what happened and when, and stacks on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  await add(page, "Take Beatrice around", "farm");
  await page.getByRole("link", { name: "Take Beatrice around" }).click();
  await page.locator(".detail").getByRole("button", { name: /^Done/ }).first().click();
  await expect(page.getByText(/done · 5m to farm/)).toBeVisible();
  await page.goto("./#history");
  const happened = rows(page).locator("td.happened");
  await expect(happened).toHaveText(["Done", "Added"]);
  await expect(rows(page).first().locator("td.when .tod")).toHaveText(/\d{1,2}:\d{2}/);
  const min = rows(page).first().locator("td.min");
  await expect(min).toHaveText("5m");
  await min.scrollIntoViewIfNeeded();
  await expect(min).toBeInViewport({ ratio: 1 });
  await expect(rows(page).first().locator("td.sub")).toBeHidden();
  await expect(rows(page).first().locator("td.tagcell")).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  // An item with its category's name says it once (Ryan, 2026-12-18).
  await page.goto("./");
  await add(page, "Cello", "Cello");
  await page.goto("./#history");
  const same = rows(page).filter({ hasText: "Cello" });
  await expect(same.locator("td.cat")).toBeHidden();
  await expect(same.locator("td.what .dot")).toBeVisible();
  await expect(rows(page).filter({ hasText: "Beatrice" }).first().locator("td.cat")).toBeVisible();
  await expectNoViolations(page);
  // On a computer it's a column of its own, with a header.
  await page.setViewportSize({ width: 1200, height: 900 });
  await expect(page.getByRole("columnheader", { name: "What happened" })).toBeVisible();
  await expect(rows(page).first().locator("td.sub")).toHaveText("—");
});
