import type { Locator, Page } from "@playwright/test";

/** On a category's page, open its name and place. */
export async function nameAndPlace(page: Page): Promise<Locator> {
  await page.getByRole("button", { name: "Name and place…" }).click();
  return page.locator('form[data-form="arrange"]');
}
