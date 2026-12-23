// Story C4: a check-in's link is optional. A link, a note, both or neither all
// save; a link that isn't http(s) is still refused.
import { expect, test } from "@playwright/test";
import { partOf } from "./partof";

// The QuickStart (O1) opens an empty cycle-in on its welcome. These tests start from the board.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
  });
});

test("a check-in saves with a link, a note, or nothing, and refuses a non-web link", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Add item…" }).click();
  await page.locator('form[data-form="add"] input[name="name"]').fill("Cello");
  await partOf(page.locator('form[data-form="add"]'), "music");
  await page.locator('form[data-form="add"] button[type="submit"]').click();
  await page.getByRole("link", { name: "Cello" }).click();

  const form = page.locator('form[data-form="checkin"]');
  const log = page.locator("ul.detlog:not(.visits) > li");
  const addCheckin = async (fields: { link?: string; notes?: string }) => {
    await page.getByRole("button", { name: "Add check-in…" }).click();
    if (fields.link !== undefined) await form.locator('input[name="link"]').fill(fields.link);
    if (fields.notes !== undefined) await form.locator('input[name="notes"]').fill(fields.notes);
    await form.getByRole("button", { name: "Save check-in" }).click();
  };

  // Neither: a bare check-in, which shows its time (story C5).
  await addCheckin({});
  await expect(log).toHaveCount(1);
  await expect(log.first().locator(".citime")).toHaveText(/\d{1,2}:\d{2}/);

  // A note only.
  await addCheckin({ notes: "bar 12 clean" });
  await expect(log).toHaveCount(2);
  await expect(page.locator("ul.detlog:not(.visits)")).toContainText("bar 12 clean");

  // A link only, which still renders as a link.
  await addCheckin({ link: "https://example.com/take-3" });
  await expect(log).toHaveCount(3);
  await expect(page.getByRole("link", { name: "example.com/take-3 ↗" })).toHaveAttribute("href", "https://example.com/take-3");

  // A non-web link is refused, and the form stays open with what was typed.
  await page.getByRole("button", { name: "Add check-in…" }).click();
  await form.locator('input[name="link"]').fill("mailto:me@example.com");
  await form.getByRole("button", { name: "Save check-in" }).click();
  await expect(form).toBeVisible();
  await expect(log).toHaveCount(3);
});
