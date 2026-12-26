// Story A1: what someone's offered is picked from and changed before any of it is added.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const link = `./#list=${Buffer.from(JSON.stringify([1, "House", [["h", "Hens", { kind: "daily" }, "Two scoops"], ["p", "Post", { kind: "weekly" }], ["b", "Bins", { kind: "weekly" }]]])).toString("base64url")}`;
const offered = (page: Page) => page.getByRole("region", { name: "A list for you: House" });

async function noViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

test("untick one, change another, and only what's ticked is added, as it was changed", async ({ page }) => {
  await page.goto(link);
  const card = offered(page);
  await expect(card.getByRole("button", { name: "Add all 3" })).toBeEnabled();
  await card.getByLabel("Put them in").fill("Ryan's place");
  await card.getByRole("checkbox", { name: "Post" }).uncheck();
  await expect(card.getByRole("checkbox", { name: "Post" })).toBeFocused();
  await expect(card.getByRole("button", { name: "Add 2" })).toBeVisible();
  await noViolations(page);

  await card.getByRole("button", { name: "Change Hens" }).click();
  const form = card.locator('form[data-form="proposed"]');
  await expect(form.getByLabel("What is it?")).toBeFocused();
  await expect(form.getByLabel("How do you do it?")).toHaveValue("Two scoops");
  await expect(card.getByRole("button", { name: /^Add/ })).toHaveCount(0);
  await noViolations(page);
  await form.getByLabel("What is it?").fill("Feed the hens");
  await form.getByRole("radio", { name: "Weekly" }).check();
  await form.getByRole("button", { name: "Keep the change" }).click();
  await expect(card.getByRole("button", { name: "Change Feed the hens" })).toBeFocused();
  // What was typed before is still there.
  await expect(card.getByLabel("Put them in")).toHaveValue("Ryan's place");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await card.getByRole("button", { name: "Add 2" }).click();
  await expect(page.locator("#app p.status")).toContainText("Added 2 things to Ryan's place");
  await expect(page.getByRole("link", { name: "Post", exact: true })).toHaveCount(0);
  await page.getByRole("link", { name: "Feed the hens", exact: true }).click();
  await expect(page.locator(".detail")).toContainText("Once a week");
  await expect(page.locator(".detail .howto")).toContainText("Two scoops");
});

test("with none ticked there's nothing to add; cancelling a change leaves it as it was", async ({ page }) => {
  await page.goto(link);
  const card = offered(page);
  await card.getByRole("button", { name: "Change Bins" }).click();
  await card.getByLabel("What is it?").fill("Something else");
  await card.getByRole("button", { name: "Cancel" }).click();
  await expect(card.getByRole("checkbox", { name: "Bins" })).toBeChecked();
  for (const name of ["Hens", "Post", "Bins"]) await card.getByRole("checkbox", { name }).uncheck();
  await expect(card.getByRole("button", { name: "None ticked" })).toBeDisabled();
  await noViolations(page);
});
