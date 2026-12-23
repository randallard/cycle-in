// Story T3 (ADR-0030): the status line after a Done offers Undo, which puts the item back and takes
// its minutes back, and nothing else.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { partOf } from "./partof";
import { timeOf } from "./yourtime";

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


async function expectNoViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

test("Undo after a Done puts the item back and takes its minutes back", async ({ page }) => {
  await page.goto("./");
  await add(page, "Water the plants", "home");
  await add(page, "Sweep", "home");

  // A plain Done: 5m to home, the item leaves the list, and Undo appears beside the message.
  const plants = page.locator("li.item", { hasText: "Water the plants" });
  await plants.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.getByText(/done · 5m to home/)).toBeVisible();
  await expect(timeOf(page, "home")).toHaveText("5 min");
  await expect(plants).toHaveCount(0);
  const undo = page.getByRole("button", { name: "Undo: put back Water the plants" });
  await expect(undo).toBeVisible();
  await expectNoViolations(page);

  await undo.click();
  await expect(page.getByText(/put back "Water the plants" · 5m taken back from home/)).toBeVisible();
  await expect(timeOf(page, "home")).toHaveText("none yet");
  await expect(plants).toHaveCount(1);
  await expect(page.getByRole("button", { name: /^Undo/ })).toHaveCount(0);

  // A later message hides the Undo: Undo only ever takes back the Done it sits beside.
  await page.locator("li.item", { hasText: "Sweep" }).getByRole("button", { name: "Done", exact: true }).click();
  await page.getByRole("button", { name: "Change time for Sweep" }).click();
  await page.getByRole("group", { name: "How long Sweep took" }).getByRole("button", { name: "30m" }).click();
  await expect(page.getByRole("button", { name: "Undo: put back Sweep" })).toBeVisible();
  await page.locator("li.item", { hasText: "Water the plants" }).getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.getByRole("button", { name: "Undo: put back Sweep" })).toHaveCount(0);
  await page.getByRole("button", { name: "Undo: put back Water the plants" }).click();
  await expect(timeOf(page, "home")).toHaveText("30 min");

  // It survives a reload: the retractions are in the log.
  await page.reload();
  await expect(timeOf(page, "home")).toHaveText("30 min");
  await expect(page.locator("li.item", { hasText: "Water the plants" })).toHaveCount(1);
});
