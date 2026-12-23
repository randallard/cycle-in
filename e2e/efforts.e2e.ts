// Story B2 (ADR-0025): a category can be labeled, put under another, and renamed, and its totals
// include everything under it.
import { expect, test, type Page } from "@playwright/test";
import { partOf } from "./partof";
import { logOn } from "./yourtime";
import { nameAndPlace } from "./arrange";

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

test("Cello goes under Musicianship as a skill, its time counts toward both, and a rename sticks", async ({ page }) => {
  await page.goto("./");
  await addItem(page, "Scales", "Celo");
  await addItem(page, "Ear training", "Musicianship");
  await logOn(page, "Celo", 20);
  await logOn(page, "Musicianship", 10);

  // Musicianship is an effort.
  await page.goto("./#focus/Musicianship");
  const arrange = await nameAndPlace(page);
  await arrange.getByRole("radio", { name: /effort/i }).check();
  await arrange.getByRole("button", { name: "Save" }).click();
  await expect(page.locator(".category > header .chip.kind")).toHaveText("effort");

  // Celo, renamed to Cello, is a skill under Musicianship.
  await page.goto("./#focus/Celo");
  const celo = await nameAndPlace(page);
  await celo.getByRole("radio", { name: /skill/i }).check();
  await celo.getByLabel("Is it part of something bigger?").selectOption("Musicianship");
  await celo.getByLabel("What's it called?").fill("Cello");
  await celo.getByRole("button", { name: "Save" }).click();
  await expect(page).toHaveURL(/#focus\/Cello$/);
  const cello = page.locator(".category");
  await expect(cello.getByRole("heading", { name: "Cello" })).toBeVisible();
  await expect(cello.locator("header .under")).toHaveText("part of Musicianship");
  await expect(cello.getByRole("link", { name: "Scales" })).toBeVisible();

  // Musicianship's totals include Cello's 20 minutes.
  await page.getByRole("link", { name: "Musicianship" }).click();
  const music = page.locator(".category");
  await expect(music.locator(".cat-time")).toContainText("30 min");
  await expect(music.locator(".includes")).toContainText(/Musicianship itself\s*10 min\s*Cello\s*20 min/);
  // What's due in Cello is on Musicianship's page too, as it is on the board.
  await expect(music.locator("li.item").filter({ hasText: "Scales" })).toContainText("Cello");

  // It survives a reload: it's all in the log.
  await page.reload();
  await expect(page.locator(".category .includes")).toContainText("Cello");
});

test("Musicianship can't be put under Cello once Cello is under it", async ({ page }) => {
  await page.goto("./");
  await addItem(page, "Scales", "Cello");
  await addItem(page, "Ear training", "Musicianship");
  await page.goto("./#focus/Cello");
  const cello = await nameAndPlace(page);
  await cello.getByLabel("Is it part of something bigger?").selectOption("Musicianship");
  await cello.getByRole("button", { name: "Save" }).click();
  await page.goto("./#focus/Musicianship");
  const options = (await nameAndPlace(page)).getByLabel("Is it part of something bigger?").locator("option");
  await expect(options).toHaveText(["No, it stands on its own"]);
});
