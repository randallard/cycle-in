// Story W15 (ADR-0053): the copy left at an old address is the same build with one tag added, so
// that's how it's tested: the tag goes into the page on its way to the browser.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { partOf } from "./partof";
import { openMore } from "./more";

const NEW = "https://ab-cycle-in.github.io/cycle-in/";
const notice = (page: Page) => page.getByRole("region", { name: "cycle-in has moved" });
const step = (page: Page, text: string) => notice(page).locator("li", { hasText: text });

async function noViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

async function oldAddress(page: Page): Promise<void> {
  await page.route(/\/cycle-in\/$/, async (route) => {
    const res = await route.fetch();
    await route.fulfill({ response: res, body: (await res.text()).replace("</head>", `<meta name="cycle-in-moved" content="${NEW}"></head>`) });
  });
}

async function addItem(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: "Add item…" }).click();
  await page.locator('form[data-form="add"] input[name="name"]').fill(name);
  await partOf(page.locator('form[data-form="add"]'), "Pets");
  await page.locator('form[data-form="add"] button[type="submit"]').click();
  await expect(page.getByRole("link", { name, exact: true })).toBeVisible();
}

test("the ordinary build says nothing about moving", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByRole("heading").first()).toBeVisible();
  await expect(page.locator(".moved, .moved-line")).toHaveCount(0);
});

test("with nothing kept here it only points to the new address, with no welcome", async ({ page }) => {
  await oldAddress(page);
  await page.goto("./");
  await expect(notice(page)).toContainText("Nothing of yours is kept here");
  await expect(notice(page).getByRole("link")).toHaveAttribute("href", NEW);
  await expect(page.locator(".qs-card, .firstrun, .what-next")).toHaveCount(0);
  await noViolations(page);
});

test("the move: back up the data and the photos, and only then clear this copy and nothing else", async ({ page }) => {
  await oldAddress(page);
  await page.goto("./");
  // Another site at the same address.
  await page.evaluate(() => {
    localStorage.setItem("another-site", "keep me");
  });
  await addItem(page, "Walk the dogs");
  await openMore(page);
  await page.getByRole("button", { name: "Background…" }).click();
  const dialog = page.locator("dialog.bgd");
  await dialog.locator('input[data-bg="upload"]').setInputFiles("public/backgrounds/animal-3.jpg");
  await dialog.getByRole("button", { name: "Done" }).click();
  await dialog.getByRole("button", { name: "Close" }).click();
  await page.reload();

  await expect(page.locator(".backup-choice")).toHaveCount(0); // the notice asks for the backup
  await expect(step(page, "Back up your photos")).toBeVisible(); // read after the board is shown
  await expect(notice(page).locator("li.done")).toHaveCount(0);
  await expect(notice(page).getByRole("button", { name: "Clear this copy…" })).toHaveCount(0);
  await noViolations(page);

  const data = page.waitForEvent("download");
  await notice(page).getByRole("button", { name: "Back up my data" }).click();
  expect((await data).suggestedFilename()).toMatch(/^cycle-in-backup-/);
  await expect(step(page, "Your data is backed up")).toHaveClass("done");
  await expect(notice(page).getByRole("button", { name: "Clear this copy…" })).toHaveCount(0);

  await notice(page).getByRole("button", { name: "Open my photos" }).click();
  const photos = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Back up photos" }).click();
  expect((await photos).suggestedFilename()).toMatch(/^cycle-in-photos-/);
  await dialog.getByRole("button", { name: "Close" }).last().click();
  await expect(step(page, "Your photos are backed up")).toHaveClass("done");

  // A change after the backup takes the offer to clear away again.
  await addItem(page, "Feed the cat");
  await expect(notice(page).getByRole("button", { name: "Clear this copy…" })).toHaveCount(0);
  const again = page.waitForEvent("download");
  await notice(page).getByRole("button", { name: "Back up my data" }).click();
  await again;

  await notice(page).getByRole("button", { name: "Clear this copy…" }).click();
  await expect(notice(page).getByRole("button", { name: "Not yet" })).toBeFocused();
  await noViolations(page);
  await notice(page).getByRole("button", { name: "Not yet" }).click();
  await expect(page.getByRole("link", { name: "Walk the dogs", exact: true })).toBeVisible();
  await notice(page).getByRole("button", { name: "Clear this copy…" }).click();
  await notice(page).getByRole("button", { name: "Yes, clear this copy" }).click();

  await expect(notice(page)).toContainText("Nothing of yours is kept here");
  await page.reload();
  await expect(notice(page)).toContainText("Nothing of yours is kept here");
  await expect(page.locator("footer.page")).toContainText("Where your things are kept");
  expect(await page.evaluate(() => localStorage.getItem("another-site"))).toBe("keep me");
});

test("an unfinished post comes first; other pages have a line to the steps", async ({ page }) => {
  await oldAddress(page);
  await page.goto("./");
  await addItem(page, "Walk the dogs");
  await page.getByRole("link", { name: "Walk the dogs", exact: true }).click();
  await expect(page.locator(".moved-line")).toContainText("cycle-in has moved");
  await noViolations(page);
  await page.getByRole("button", { name: "Create a post…" }).click();
  await page.locator("section.publish").getByLabel("Title").fill("A walk");
  await page.locator(".moved-line").getByRole("link", { name: "How to move what's here" }).click();
  await expect(notice(page).locator("li").first()).toContainText("Save or publish your unfinished post");
  await page.getByRole("region", { name: "Unfinished post" }).getByRole("button", { name: "Save for later" }).click();
  await expect(step(page, "unfinished post")).toHaveCount(0);
  await expect(step(page, "Back up your data")).toBeVisible();
});
