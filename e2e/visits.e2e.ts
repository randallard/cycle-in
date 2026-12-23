// Story C3 (ADR-0022): opening an item's page records a visit, once a day, and
// finishing it gives the visit its end.
import { expect, test } from "@playwright/test";
import { partOf } from "./partof";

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
  await partOf(page.locator('form[data-form="add"]'), "music");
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

// Ryan's phone run (2026-12-17): at phone width the heading wrapped to "visit / s".
test("at phone width, the visits heading keeps its word whole", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  await page.getByRole("button", { name: "Add item…" }).click();
  await page.locator('form[data-form="add"] input[name="name"]').fill("Take Beatrice around the property");
  await partOf(page.locator('form[data-form="add"]'), "farm");
  await page.locator('form[data-form="add"] button[type="submit"]').click();
  await page.getByRole("link", { name: "Take Beatrice around the property" }).click();
  const h2 = page.locator("details.item-visits > summary h2", { hasText: "Visits" });
  await expect(h2).toBeVisible();
  const lines = await h2.evaluate((el) => {
    const r = document.createRange();
    r.selectNodeContents(el);
    return new Set([...r.getClientRects()].map((b) => Math.round(b.top))).size;
  });
  expect(lines).toBe(1);
});
