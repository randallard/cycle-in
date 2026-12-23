// Story T2 (ADR-0029): fix a logged entry: edit its minutes (the log shows "(was 3h00)"), remove it
// (it stays listed, struck through, with Put back), and find both in History, the master log.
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

const today = (page: Page, category: string) =>
  page.locator(`section.panel:has(h2:text-is("${category}")) .stats li`).first().locator(".v");

async function expectNoViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

test("an entry is corrected with a trail, removed and put back, in the item's log and History", async ({ page }) => {
  await page.goto("./");
  await add(page, "Sweep", "home");
  await add(page, "Scales", "music");

  // Three hours, logged by mistake through Done ▾ other….
  await page.getByRole("button", { name: "Choose how long Sweep took" }).click();
  await page.getByRole("button", { name: "other…" }).click();
  await page.locator('form[data-form="done-other"] input[name="minutes"]').fill("180");
  await page.locator('form[data-form="done-other"]').getByRole("button", { name: "Done", exact: true }).click();
  await expect(today(page, "home")).toHaveText("3h00");

  // Edit it to one hour on the item's page, reached through History's link (the done item has
  // left the board): the log shows the trail, the total the new value.
  await page.getByRole("link", { name: "History" }).click();
  await page.getByRole("button", { name: "Time only" }).click(); // T4: time entries, not item changes
  await page.locator("tr", { hasText: "Sweep" }).getByRole("link", { name: "Sweep" }).click();
  await page.getByRole("button", { name: /^Edit Sweep's 3h00 on / }).click();
  const box = page.locator('form[data-form="edit-entry"]');
  await expect(box.locator('input[name="minutes"]')).toBeFocused();
  await expectNoViolations(page);
  await box.locator('input[name="minutes"]').fill("60");
  await box.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(/^home: 3h00 → 1h00 on /)).toBeVisible();
  await expect(page.locator("ul.detlog li", { hasText: "1h00" }).locator(".was")).toHaveText(" (was 3h00)");

  // Remove it: it stays listed, struck through, with Put back; Undo on the status line too.
  await page.getByRole("button", { name: /^Edit Sweep's 1h00 on / }).click();
  await page.locator('form[data-form="edit-entry"]').getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText(/^removed Sweep's 1h00 on /)).toBeVisible();
  const removedRow = page.locator("ul.detlog li.removed");
  await expect(removedRow).toContainText("removed");
  await expectNoViolations(page);
  await page.getByRole("button", { name: /^Undo: put back Sweep's 1h00/ }).click();
  await expect(removedRow).toHaveCount(0);

  // Remove again, and look in History: the row is struck through there too, and the item links.
  await page.getByRole("button", { name: /^Edit Sweep's 1h00 on / }).click();
  await page.locator('form[data-form="edit-entry"]').getByRole("button", { name: "Remove" }).click();
  await expect(removedRow).toHaveCount(1);
  await page.goto("./");
  await expect(today(page, "home")).toHaveText("0m");
  await page.getByRole("link", { name: "History" }).click();
  await page.getByRole("button", { name: "Time only" }).click(); // T4: time entries, not item changes
  const row = page.locator("tr.removed", { hasText: "Sweep" });
  await expect(row).toContainText("removed");
  await expect(row.getByRole("link", { name: "Sweep" })).toHaveAttribute("href", /#item\//);
  await expectNoViolations(page);

  // Put back from History: the hour counts again.
  await row.getByRole("button", { name: /^Put back Sweep's 1h00/ }).click();
  await expect(page.locator("tr.removed")).toHaveCount(0);
  await expect(page.locator("tr", { hasText: "Sweep" }).locator(".was")).toHaveText(" (was 3h00)");
  await page.goto("./");
  await expect(today(page, "home")).toHaveText("1h00");
});

test("History shows the 15 most recent entries, then all of them on request", async ({ page }) => {
  await page.goto("./");
  await add(page, "Scales", "music");
  const panel = page.locator('section.panel:has(h2:text-is("music"))');
  for (let i = 0; i < 17; i++) {
    await panel.getByRole("button", { name: "Log time…" }).click();
    await panel.locator('form[data-form="panel-log"] input[name="minutes"]').fill("5");
    await panel.locator('form[data-form="panel-log"]').getByRole("button", { name: "Save log" }).click();
  }
  await page.getByRole("link", { name: "History" }).click();
  await page.getByRole("button", { name: "Time only" }).click(); // T4: time entries, not item changes
  await expect(page.locator('section[aria-label="Log entries"] tbody tr')).toHaveCount(15);
  await page.getByRole("button", { name: "Show all 17 entries" }).click();
  await expect(page.locator('section[aria-label="Log entries"] tbody tr')).toHaveCount(17);
});
