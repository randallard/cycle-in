// Story B2 (ADR-0025): a category can be labeled, put under another, and renamed, and its totals
// include everything under it.
import { expect, test, type Page } from "@playwright/test";
import { partOf } from "./partof";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
  });
});

async function addItem(page: Page, name: string, category: string): Promise<void> {
  await page.getByRole("button", { name: "Add item…" }).click();
  await page.locator('form[data-form="add"] input[name="name"]').fill(name);
  await partOf(page.locator('form[data-form="add"]'), category);
  await page.locator('form[data-form="add"] button[type="submit"]').click();
}

async function logTime(page: Page, category: string, minutes: number): Promise<void> {
  const panel = page.locator("section.panel", { has: page.getByRole("heading", { name: category, exact: true }) });
  await panel.getByRole("button", { name: "Log time…" }).click();
  await panel.locator('input[name="minutes"]').fill(String(minutes));
  await panel.getByRole("button", { name: "Save log" }).click();
}

test("Cello goes under Musicianship as a skill, its time counts toward both, and a rename sticks", async ({ page }) => {
  await page.goto("./");
  await addItem(page, "Scales", "Celo");
  await addItem(page, "Ear training", "Musicianship");
  await logTime(page, "Celo", 20);
  await logTime(page, "Musicianship", 10);

  // Musicianship is an effort.
  await page.goto("./#focus/Musicianship");
  const arrange = page.getByRole("form", { name: "Arrange Musicianship" });
  await arrange.getByLabel("Label").selectOption("effort");
  await arrange.getByRole("button", { name: "Save" }).click();
  await expect(page.locator("section.panel header .chip.kind")).toHaveText("effort");

  // Celo, renamed to Cello, is a skill under Musicianship.
  await page.goto("./#focus/Celo");
  const celo = page.getByRole("form", { name: "Arrange Celo" });
  await celo.getByLabel("Label").selectOption("skill");
  await celo.getByLabel("Put under").selectOption("Musicianship");
  await celo.getByLabel("Name").fill("Cello");
  await celo.getByRole("button", { name: "Save" }).click();
  await expect(page).toHaveURL(/#focus\/Cello$/);
  const cello = page.locator("section.panel");
  await expect(cello.getByRole("heading", { name: "Cello" })).toBeVisible();
  await expect(cello.locator("header .under")).toHaveText("under Musicianship");
  await expect(cello.getByRole("link", { name: "Scales" })).toBeVisible();

  // Musicianship's totals include Cello's 20 minutes.
  await page.getByRole("link", { name: "Musicianship" }).click();
  const music = page.locator("section.panel");
  await expect(music.locator(".stats li").first()).toContainText("30");
  await expect(music.locator(".includes")).toContainText("Includes Cello");
  await expect(music.locator(".includes")).toContainText("10");

  // It survives a reload: it's all in the log.
  await page.reload();
  await expect(page.locator("section.panel .includes")).toContainText("Includes Cello");
});

test("Musicianship can't be put under Cello once Cello is under it", async ({ page }) => {
  await page.goto("./");
  await addItem(page, "Scales", "Cello");
  await addItem(page, "Ear training", "Musicianship");
  await page.goto("./#focus/Cello");
  await page.getByRole("form", { name: "Arrange Cello" }).getByLabel("Put under").selectOption("Musicianship");
  await page.getByRole("form", { name: "Arrange Cello" }).getByRole("button", { name: "Save" }).click();
  await page.goto("./#focus/Musicianship");
  const options = page.getByRole("form", { name: "Arrange Musicianship" }).getByLabel("Put under").locator("option");
  await expect(options).toHaveText(["nothing (top level)"]);
});
