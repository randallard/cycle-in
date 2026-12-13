// Story B3 (ADR-0026, ADR-0027): a one-off can have a due date. It leads the board from its own
// number of days before (three when it doesn't say), and is marked overdue once the date passes. A
// due date on a repeating item is refused.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
  });
});

const dayFromToday = (n: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${String(d.getFullYear())}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

async function add(page: Page, name: string, kind: string, due?: string, lead?: string): Promise<void> {
  await page.getByRole("button", { name: "Add item…" }).click();
  const form = page.locator('form[data-form="add"]');
  await form.locator('input[name="name"]').fill(name);
  await form.locator('input[name="category"]').fill("home");
  await form.locator('select[name="kind"]').selectOption(kind);
  if (due !== undefined) await form.locator('input[name="due"]').fill(due);
  if (lead !== undefined) await form.locator('input[name="lead"]').fill(lead);
  await form.locator('button[type="submit"]').click();
}

test("dated one-offs lead the board, overdue first, and a repeating item can't take a date", async ({ page }) => {
  await page.goto("./");
  await add(page, "Water the plants", "daily");
  await add(page, "Renew licence", "one-off", dayFromToday(20));
  await add(page, "Pay the plumber", "one-off", dayFromToday(1));
  await add(page, "Return library books", "one-off", dayFromToday(-2));
  // Ten days out, but it asks to come to the top two weeks ahead.
  await add(page, "Book the flights", "one-off", dayFromToday(10), "14");

  const cards = page.locator(".strip .card");
  await expect(cards.first()).toContainText("Return library books");
  await expect(cards.first()).toContainText(/overdue since/);
  await expect(cards.first()).toHaveClass(/overdue/);
  await expect(cards.nth(1)).toContainText("Pay the plumber");
  await expect(cards.nth(1)).toContainText("due tomorrow");
  await expect(cards.nth(2)).toContainText("Book the flights");
  // Twenty days out is an ordinary one-off for now, without a due chip.
  await expect(page.getByText("due tomorrow")).toHaveCount(1);

  // A due date on a daily item is refused, and the form stays open.
  await page.getByRole("button", { name: "Add item…" }).click();
  const form = page.locator('form[data-form="add"]');
  await form.locator('input[name="name"]').fill("Stretch");
  await form.locator('input[name="category"]').fill("health");
  await form.locator('input[name="due"]').fill(dayFromToday(2));
  await form.locator('button[type="submit"]').click();
  await expect(page.getByText("a due date is only for a one-off")).toBeVisible();
  await expect(form).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();

  // Done clears it.
  await cards.first().getByRole("button", { name: "Done" }).click();
  await expect(page.getByText(/overdue since/)).toHaveCount(0);

  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
});
