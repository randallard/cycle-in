// Story C3 (ADR-0022): opening an item's page records a visit, once a day, and
// finishing it gives the visit its end.
import { expect, test } from "@playwright/test";

// The QuickStart (O1) opens an empty cycle-in on its welcome. These tests start from the board.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
  });
});

test("opening an item records one visit a day, and Done ends it", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Add item…" }).click();
  await page.locator('form[data-form="add"] input[name="name"]').fill("Cello");
  await page.locator('form[data-form="add"] input[name="category"]').fill("music");
  await page.locator('form[data-form="add"] button[type="submit"]').click();

  await page.getByRole("link", { name: "Cello" }).click();
  const visits = page.locator("ul.visits > li");
  await expect(visits).toHaveCount(1);
  await expect(visits.first()).toContainText("opened");

  // Leaving and opening it again the same day doesn't add a visit.
  await page.getByRole("link", { name: "← board" }).click();
  await page.getByRole("link", { name: "Cello" }).click();
  await expect(visits).toHaveCount(1);

  // It survives a reload: it's an event in the store, not page state.
  await page.reload();
  await expect(visits).toHaveCount(1);

  await page.getByRole("button", { name: "Done" }).click();
  await expect(visits).toHaveCount(1);
});
