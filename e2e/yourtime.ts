import type { Locator, Page } from "@playwright/test";

/** A category's time on the board, for the period showing: "5 min", or "none yet". */
export const timeOf = (page: Page, category: string): Locator =>
  page.locator(".yourtime .leg", { has: page.locator(`.cat:text-is("${category}")`) }).locator(".delta");

/** Log minutes on a category itself, from its page, and come back to the board. */
export async function logOn(page: Page, category: string, minutes: number): Promise<void> {
  await page.goto(`./#focus/${encodeURIComponent(category)}`);
  await page.getByRole("button", { name: "Log time…" }).click();
  await page.locator('form[data-form="panel-log"] input[name="minutes"]').fill(String(minutes));
  await page.getByRole("button", { name: "Save log" }).click();
  await page.goto("./#");
}
