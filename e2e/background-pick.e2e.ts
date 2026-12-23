// Story M3: "Let's pick a background" opens the QuickStart: upload, an example, a search, or skip.
// Openverse is stood in for by page.route, so the test never leaves the machine.
import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { openMore } from "./more";

const card = (page: Page) => page.locator(".qs-card");
const heading = (page: Page) => card(page).getByRole("heading");
const choose = (page: Page, name: string) => card(page).getByRole("button", { name, exact: true }).click();
const JPEG = readFileSync("public/backgrounds/sky-1.jpg");

async function expectNoViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

/** Leave the walkthrough for the board, then peek at the photo. */
async function peek(page: Page): Promise<void> {
  await choose(page, "I'll find my way");
  await openMore(page);
  await page.getByRole("button", { name: "Peek at the photo" }).click();
  await expect(page.locator("html")).toHaveClass(/peek/);
}

test("an example: picked from the grid, shown behind the app, credited on peek", async ({ page }) => {
  await page.goto("./");
  await expect(heading(page)).toHaveText("Welcome to cycle-in");
  for (const name of ["Upload your own", "Pick an example", "Search for one", "Skip"]) {
    await expect(card(page).getByText(name, { exact: true })).toBeVisible();
  }
  await choose(page, "Pick an example");
  await expect(heading(page)).toHaveText("Pick an example");
  await expect(card(page).locator(".qs-photo")).toHaveCount(13);
  await expectNoViolations(page);
  // None is shown until picked.
  await expect(page.locator("html")).not.toHaveAttribute("data-bg");

  await card(page).getByRole("button", { name: "A pug wrapped in a striped blanket on a forest path" }).click();
  await expect(heading(page)).toHaveText("Want help getting started?");
  await expect(page.locator("html")).toHaveAttribute("data-bg", "frost");

  await peek(page);
  const credit = page.locator(".bg-credit");
  await expect(credit).toBeVisible();
  await expect(credit.getByRole("link", { name: "Pug Dog" })).toHaveAttribute("href", "https://stocksnap.io/photo/pug-dog-JHPVE3XLUE");
  await expect(credit.getByRole("link", { name: "Matthew Henry" })).toHaveAttribute("href", "https://stocksnap.io/author/200");
  await expect(credit).toContainText("on StockSnap · CC0 1.0");
  await page.keyboard.press("Escape");
  await expect(page.locator("html")).not.toHaveClass(/peek/);
  await expect(credit).toBeHidden();

  // The Background dialog names it by its credit.
  await openMore(page);
  await page.getByRole("button", { name: "Background…" }).click();
  await expect(page.getByText(/^Pug Dog by Matthew Henry, from StockSnap/)).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();

  // With a photo on this device, the QuickStart now starts at the welcome.
  await openMore(page);
  await page.getByRole("button", { name: "QuickStart" }).click();
  await expect(heading(page)).toHaveText("Welcome to cycle-in");
  await expect(card(page).getByRole("button", { name: "Walk me through it" })).toBeVisible();
});

test("a search: CC0 and public-domain only, sharp photos first, the soft one said, the pick credited", async ({ page }) => {
  const asked: URL[] = [];
  await page.route("https://api.openverse.org/v1/images/**", async (route) => {
    asked.push(new URL(route.request().url()));
    await route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      json: {
        results: [
          {
            id: "small",
            title: "Little Sunrise",
            url: "https://photos.example/small.jpg",
            thumbnail: "https://photos.example/small-thumb.jpg",
            foreign_landing_url: "https://photos.example/page/small",
            creator: "Someone Small",
            license: "cc0",
            license_version: "1.0",
            source: "stocksnap",
            width: 960,
            height: 640,
          },
          {
            id: "big",
            title: "Big Sunrise",
            url: "https://photos.example/big.jpg",
            thumbnail: "https://photos.example/big-thumb.jpg",
            foreign_landing_url: "https://photos.example/page/big",
            creator: "Someone Big",
            creator_url: "https://photos.example/someone",
            license: "pdm",
            license_version: "1.0",
            source: "flickr",
            width: 4000,
            height: 2600,
          },
          { id: "broken", title: "No image", license: "cc0", width: 10, height: 10 },
        ],
      },
    });
  });
  await page.route("https://photos.example/*.jpg", (route) =>
    route.fulfill({ headers: { "access-control-allow-origin": "*" }, contentType: "image/jpeg", body: JPEG })
  );

  await page.goto("./");
  await choose(page, "Search for one");
  await expect(heading(page)).toHaveText("Search for a photo");
  await card(page).getByLabel("Search for").fill("sunrise");
  await card(page).getByRole("button", { name: "Search" }).click();

  const results = card(page).locator(".qs-photo");
  await expect(results).toHaveCount(2);
  await expect(results.nth(0)).toHaveAccessibleName("Use Big Sunrise by Someone Big");
  await expect(results.nth(1)).toHaveAccessibleName("Use Little Sunrise by Someone Small (soft on a big screen)");
  expect(asked[0]?.searchParams.get("q")).toBe("sunrise");
  expect(asked[0]?.searchParams.get("license")).toBe("cc0,pdm");
  await expectNoViolations(page);

  await results.nth(0).click();
  // UAT #17: a found photo asks where its subject is; Skip leaves it in the centre.
  await expect(heading(page).first()).toHaveText("Your background");
  await expect(card(page).getByRole("heading", { name: "Where's the subject?" })).toBeVisible();
  await choose(page, "Skip"); // it saves the centre first, so the welcome comes a moment later
  await expect(card(page).getByRole("heading", { name: "Want help getting started?" })).toBeVisible();
  await expect(heading(page)).toHaveText("Want help getting started?");
  await expect(page.locator("html")).toHaveAttribute("data-bg", "frost");
  await peek(page);
  await expect(page.locator(".bg-credit")).toContainText("Big Sunrise by Someone Big on Flickr · Public Domain Mark 1.0");
});

test("a search that Openverse turns away says so, and stays put", async ({ page }) => {
  await page.route("https://api.openverse.org/v1/images/**", (route) =>
    route.fulfill({ status: 429, headers: { "access-control-allow-origin": "*" }, body: "{}" })
  );
  await page.goto("./");
  await choose(page, "Search for one");
  await card(page).getByLabel("Search for").fill("lake");
  await card(page).getByRole("button", { name: "Search" }).click();
  await expect(card(page).getByRole("alert")).toContainText("Try again in a minute");
  await expect(heading(page)).toHaveText("Search for a photo");
});

test("upload your own: where its subject is, as Background… asks, and no credit to show", async ({ page }) => {
  await page.goto("./");
  await card(page).locator("input[data-qs-upload]").setInputFiles("public/backgrounds/animal-2.jpg");
  await expect(page.locator("html")).toHaveAttribute("data-bg", "frost");

  // UAT #17: the subject, by a tap and the arrow keys, as in the Background dialog.
  await expect(heading(page).first()).toHaveText("Your background");
  const pick = card(page).locator('[data-bg="pick"]');
  await expect(pick).toHaveAttribute("aria-label", /50% across, 50% down/);
  await expectNoViolations(page);
  const box = await pick.locator("img").boundingBox();
  if (box === null) throw new Error("no picker");
  await pick.locator("img").click({ position: { x: box.width * 0.3, y: box.height * 0.7 } });
  await expect(pick).toHaveAttribute("aria-label", /30% across, 70% down/);
  await expect(pick).toBeFocused();
  await pick.press("ArrowUp");
  await expect(pick).toHaveAttribute("aria-label", /30% across, 65% down/);
  await expect(pick).toBeFocused();
  await choose(page, "Done");
  await expect(heading(page)).toHaveText("Want help getting started?");

  // Back to the subject, then the first step: each knows what was picked.
  await page.getByRole("button", { name: "← Back" }).click();
  await expect(pick).toHaveAttribute("aria-label", /30% across, 65% down/);
  await page.getByRole("button", { name: "← Back" }).click();
  await expect(card(page)).toContainText("You've picked one.");
  await choose(page, "Go on");
  await peek(page);
  await expect(page.locator(".bg-credit")).toBeHidden();

  // The photo keeps it: Background… shows the same point.
  await page.locator("html").click();
  await openMore(page);
  await page.getByRole("button", { name: "Background…" }).click();
  const dialog = page.getByRole("dialog", { name: "Background" });
  await dialog.getByRole("button", { name: /^Set the subject of the photo/ }).click();
  await expect(dialog.locator('[data-bg="pick"]')).toHaveAttribute("aria-label", /30% across, 65% down/);
});

test("an example knows its subject, so the QuickStart doesn't ask", async ({ page }) => {
  await page.goto("./");
  await choose(page, "Pick an example");
  await card(page).getByRole("button", { name: "A pug wrapped in a striped blanket on a forest path" }).click();
  await expect(heading(page)).toHaveText("Want help getting started?");
});
