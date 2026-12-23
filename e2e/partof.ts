import type { Locator } from "@playwright/test";

/** Say what an item is part of, as a person would: tap the category if it's offered, or type it. */
export async function partOf(form: Locator, category: string): Promise<void> {
  const offered = form.getByRole("radio", { name: category, exact: true });
  if ((await offered.count()) > 0) {
    await offered.check();
    return;
  }
  const other = form.getByRole("radio", { name: "Something else" });
  if ((await other.count()) > 0) await other.check();
  await form.locator('[name="category"]').fill(category);
}
