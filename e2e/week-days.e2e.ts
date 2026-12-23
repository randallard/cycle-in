// Story B6 (ADR-0062): days for a weekly item, on the forms and the board.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { partOf } from "./partof";

async function noViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

test("plants on Saturday or Sunday: chosen when adding, off the board till then, done once for the weekend", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
  });
  await page.clock.install({ time: new Date("2026-12-22T09:00:00") }); // a Tuesday
  await page.goto("./");
  await page.getByRole("button", { name: "Add item…" }).click();
  const form = page.locator('form[data-form="add"]');
  const days = form.getByRole("group", { name: /On certain days/ });
  await expect(days).toBeHidden();
  await form.locator('input[name="name"]').fill("Water the plants");
  await partOf(form, "House");
  await form.locator('[name="kind"][value="weekly"]').check();
  await expect(days).toBeVisible();
  await expect(days.locator(".which")).toBeHidden();
  await days.getByLabel("Saturday").check();
  await days.getByLabel("Sunday").check();
  await expect(days.getByRole("radio", { name: "Either day" })).toBeChecked();
  await expect(form.locator(".preview")).toContainText("Saturday or Sunday");
  await expect(days.locator(".straddle")).toBeHidden();
  await days.getByLabel("Monday").check();
  await expect(days.locator(".straddle")).toBeVisible();
  await days.getByLabel("Monday").uncheck();
  await noViolations(page);
  await form.locator('button[type="submit"]').click();
  const row = page.locator("li.item").filter({ hasText: "Water the plants" });
  await expect(page.locator("#app p.status")).toContainText("It shows on Sat or Sun");
  await expect(row).toHaveCount(0);
  // Till then, its category's page has it.
  await page.goto("./#focus/House");
  await expect(page.locator(".otherdays").getByRole("link", { name: /Water the plants/ })).toContainText("Sat or Sun");
  await noViolations(page);
  await page.goto("./#");

  await page.clock.setSystemTime(new Date("2026-12-26T09:00:00"));
  await page.reload();
  await expect(row.first()).toContainText("Saturday or Sunday");
  await row.first().getByRole("button", { name: "Done", exact: true }).click();
  // Saved once it's off the list; a reload before then could beat it.
  await expect(row).toHaveCount(0);
  await page.clock.setSystemTime(new Date("2026-12-27T09:00:00"));
  await page.reload();
  await expect(row).toHaveCount(0);
  await page.clock.setSystemTime(new Date("2027-01-02T09:00:00"));
  await page.reload();
  await expect(row.first()).toBeVisible();

  // Changed later: the form holds what it has, and every one of them is a choice.
  await row.first().getByRole("link", { name: "Water the plants" }).click();
  await page.getByRole("button", { name: "Change how often…" }).click();
  const change = page.locator('form[data-form="cadence"]');
  await expect(change.getByLabel("Saturday")).toBeChecked();
  await expect(change.getByLabel("Friday")).not.toBeChecked();
  await change.getByRole("radio", { name: "Both days" }).check();
  await noViolations(page);
  await change.locator('button[type="submit"]').click();
  await expect(page.locator(".detail")).toContainText("Every Saturday and Sunday");
});
