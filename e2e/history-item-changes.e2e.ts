// Story T4 (ADR-0033, ADR-0034): History's master log lists what happened to items beside the time
// logged; a Done with its minutes is one row; Everything / Time only / Item changes filter it.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
  });
});

async function add(page: Page, name: string, category: string): Promise<void> {
  await page.getByRole("button", { name: "Add item…" }).click();
  const form = page.locator('form[data-form="add"]');
  await form.locator('input[name="name"]').fill(name);
  await form.locator('input[name="category"]').fill(category);
  await form.locator('button[type="submit"]').click();
}

async function expectNoViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

const rows = (page: Page) => page.locator('section[aria-label="Log entries"] tbody tr');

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
  await expect(rows(page)).toContainText("added");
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
