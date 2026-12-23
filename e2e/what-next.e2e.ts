// Story O8: the What next? card, at the end of the QuickStart and on the board; story O10: moving to
// another device, the first quick start on it.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { partOf } from "./partof";

const card = (page: Page) => page.locator(".qs-card");
const heading = (page: Page) => card(page).getByRole("heading").first();
const choose = (page: Page, name: string) => card(page).getByRole("button", { name, exact: true }).click();
const board = (page: Page) => page.locator("#app > .board:not(.quickstart) .what-next");
const status = (page: Page) => page.locator("#app p.status");

async function noViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

async function addItem(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Add item…" }).click();
  await page.locator('form[data-form="add"] input[name="name"]').fill("Cello");
  await partOf(page.locator('form[data-form="add"]'), "Music");
  await page.locator('form[data-form="add"] button[type="submit"]').click();
  await expect(page.getByRole("link", { name: "Cello" })).toBeVisible();
}

test("the QuickStart ends on What next?; the board keeps it until it's put away; the top bar always has it", async ({ page }) => {
  await page.goto("./");
  await choose(page, "Skip");
  await choose(page, "Walk me through it");
  await card(page).getByLabel("Skill").fill("Cello");
  await choose(page, "Next");
  await choose(page, "Skip for now");
  await choose(page, "Just Cello");
  await choose(page, "Every day");
  await choose(page, "Not yet");
  await choose(page, "Add these");
  await choose(page, "Not now");
  await expect(heading(page)).toHaveText("You're set up");
  const inWalk = card(page).locator(".what-next");
  await expect(inWalk.getByRole("heading")).toHaveText("What next?");
  await expect(inWalk.locator("li b")).toHaveText(["Start an effort", "Use it on another device", "Start your public site", "Share a site with someone", "Join a shared site", "Share items with someone, privately"]);
  await noViolations(page);

  await choose(page, "Go to my list");
  await expect(board(page).getByRole("heading")).toHaveText("What next?");
  await noViolations(page);
  await board(page).getByRole("button", { name: "Put this away" }).click();
  await expect(board(page)).toHaveCount(0);
  await expect(status(page)).toHaveText("Put away. What next? is always at the top.");
  await page.reload();
  await expect(board(page)).toHaveCount(0);

  await page.locator(".top nav").getByRole("button", { name: "What next?" }).click();
  await expect(board(page).getByRole("heading")).toHaveText("What next?");
  await board(page).getByRole("button", { name: "Close" }).click();
  await expect(board(page)).toHaveCount(0);
});

test("another device: back up here, the steps for there, then it's ticked and the card goes", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
  });
  await page.clock.install({ time: new Date("2026-12-14T10:00:00") });
  await page.goto("./");
  await expect(board(page)).toHaveCount(1); // on an empty board too
  await addItem(page);
  // K1's question is on the board too; this is about the card.
  await board(page).getByRole("button", { name: "Start: Use it on another device" }).click();

  await expect(heading(page)).toHaveText("Use cycle-in on another device");
  await expect(card(page)).toContainText("This also sets your backup reminder");
  await expect(page.locator(".quickstart nav").getByRole("button", { name: "← Back" })).toHaveCount(0);
  await noViolations(page);
  const saving = page.waitForEvent("download");
  await choose(page, "Back up this device");
  expect((await saving).suggestedFilename()).toBe("cycle-in-backup-2026-12-14.json");

  await expect(heading(page)).toHaveText("On the other device");
  await expect(card(page).getByRole("link")).toHaveAttribute("href", /\/cycle-in\/$/);
  await noViolations(page);
  await choose(page, "Next");
  // No photo on this device, so no photos step.
  await expect(heading(page)).toHaveText("That's it");
  await choose(page, "Done");

  await expect(status(page)).toHaveText("Another device: done. Import the newest backup there whenever it falls behind.");
  // Ticked, and the card stays for what's left (an effort).
  await expect(board(page).locator("li.done")).toHaveText(/Use it on another device/);
  await expect(page.locator(".backup-choice")).toHaveCount(0); // the backup set the recommended plan
  await expect(board(page).getByRole("button", { name: "Again: Use it on another device" })).toBeVisible();

  // An effort ticks itself from the log (B2's label).
  await page.goto("./#focus/Music");
  await page.locator('form[data-form="arrange"] select[name="label"]').selectOption("effort");
  await page.locator('form[data-form="arrange"]').getByRole("button", { name: "Save" }).click();
  await expect(page.locator(".panel header .chip.kind")).toHaveText("effort"); // saved before leaving
  await page.goto("./");
  await expect(board(page).locator("li.done b")).toHaveText(["Start an effort", "Use it on another device"]);
});

test("with photos there's a photos step; Back and Close work, and Close keeps it on the card", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
  });
  await page.goto("./");
  await page.getByRole("button", { name: "Background…" }).click();
  await page.locator('dialog.bgd input[data-bg="upload"]').setInputFiles("public/backgrounds/animal-3.jpg");
  await page.locator("dialog.bgd").getByRole("button", { name: "Done" }).click();
  await page.locator("dialog.bgd").getByRole("button", { name: "Close" }).click();
  await addItem(page);

  await board(page).getByRole("button", { name: "Start: Use it on another device" }).click();
  await choose(page, "I have a recent backup");
  await choose(page, "Next");
  await expect(heading(page)).toHaveText("Your photos too?");
  await page.locator(".quickstart nav").getByRole("button", { name: "← Back" }).click();
  await expect(heading(page)).toHaveText("On the other device");
  await choose(page, "Next");
  await choose(page, "Open my photos");
  await expect(page.locator("dialog.bgd")).toBeVisible();
  await page.locator("dialog.bgd").getByRole("button", { name: "Close" }).click();
  await page.locator(".quickstart nav").getByRole("button", { name: "Close" }).click();
  await expect(status(page)).toHaveText("Another device: stopped. It's under What next? whenever you want it.");
  await expect(board(page).getByRole("button", { name: "Start: Use it on another device" })).toBeVisible();
});

// Story O9: starting an effort, "Go straight to tasks" for now (research joins with R1).
test("start an effort: name it, put what's there under it, add a first task, and it's ticked", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
    localStorage.setItem("cycle-in.backup", JSON.stringify({ how: "email", plan: "weekly" }));
  });
  await page.goto("./");
  await addItem(page);
  await board(page).getByRole("button", { name: "Start: Start an effort" }).click();

  await expect(heading(page)).toHaveText("Is there an effort you'd like to start?");
  await noViolations(page);
  await choose(page, "Next");
  await expect(card(page).getByRole("alert")).toContainText("Name the effort");
  await card(page).getByLabel("Effort").fill("Staying limber");
  await choose(page, "Next");

  await expect(heading(page)).toHaveText("Anything you already do that belongs under Staying limber?");
  await card(page).getByRole("checkbox", { name: "Music" }).check();
  await noViolations(page);
  await choose(page, "Next");

  await expect(heading(page)).toHaveText("What's a first task for Staying limber?");
  await card(page).getByLabel("Task").fill("Morning stretch");
  await choose(page, "Next");
  await choose(page, "Every week");
  await expect(heading(page)).toHaveText("Here's what I'll add");
  await expect(card(page).locator("ul.qs-plan li")).toHaveText([
    "Staying limber, a new effort",
    "Music goes under Staying limber",
    "Morning stretch in Staying limber, every week",
  ]);
  await choose(page, "Add these");
  await expect(heading(page)).toHaveText("You're set up"); // a plan is chosen, so no backup step
  await expect(card(page).locator(".what-next li.done")).toContainText("Start an effort");
  await choose(page, "Go to my list");

  await page.goto("./#focus/Staying%20limber");
  await expect(page.locator(".panel").first()).toContainText("effort");
  await expect(page.locator(".panel .includes").first()).toContainText("Includes Music.");
});

test("an effort can start with no task yet; Back from the first task returns to what goes under it", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
  });
  await page.goto("./");
  await addItem(page);
  await board(page).getByRole("button", { name: "Start: Start an effort" }).click();
  await card(page).getByLabel("Effort").fill("Staying limber");
  await choose(page, "Next");
  await choose(page, "Next");
  await page.locator(".quickstart nav").getByRole("button", { name: "← Back" }).click();
  await expect(heading(page)).toHaveText("Anything you already do that belongs under Staying limber?");
  await choose(page, "Next");
  await choose(page, "Not yet");
  await expect(card(page).locator("ul.qs-plan li")).toHaveText(["Staying limber, a new effort"]);
  await choose(page, "Add these");
  // Nothing added to keep up with, so no backup step either.
  await expect(heading(page)).toHaveText("You're set up");
});

// Stories W1 and O11: starting your public site, with its address kept in the log.
test("start your public site: the template, Pages, the address into the log, site.yaml, and it's ticked", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
    localStorage.setItem("cycle-in.backup", JSON.stringify({ how: "email", plan: "weekly", last: { at: new Date().toISOString(), count: 999 } }));
    localStorage.setItem("cycle-in.what-next", JSON.stringify({ done: ["device"], dismissed: false }));
  });
  await page.goto("./");
  await addItem(page);
  await board(page).getByRole("button", { name: "Start: Start your public site" }).click();

  await expect(heading(page)).toHaveText("Start your public site");
  await expect(card(page)).toContainText("needs a free GitHub account");
  await expect(card(page)).toContainText("easy to change later");
  await noViolations(page);
  await choose(page, "Next");
  await expect(heading(page)).toHaveText("Make your site's repo");
  const template = card(page).getByRole("link", { name: "Open the template on GitHub" });
  await expect(template).toHaveAttribute("href", "https://github.com/new?template_owner=rk-cycle-in&template_name=cycle-in-site-starter&visibility=public");
  await expect(template).toHaveAttribute("target", "_blank");
  await expect(card(page)).toContainText("Any name will do for now");
  await expect(card(page)).toContainText("keeps itself up to date");
  await noViolations(page);
  await choose(page, "Done, next");
  await expect(heading(page)).toHaveText("Turn on Pages");
  await choose(page, "Done, next");

  await expect(heading(page)).toHaveText("Paste your repo's address");
  await card(page).getByLabel("Repo address").fill("https://gitlab.com/someone/my-cycle-in");
  await choose(page, "Save");
  await expect(card(page).getByRole("alert")).toContainText("That isn't a GitHub repo's address");
  await card(page).getByLabel("Repo address").fill("https://github.com/someone/my-cycle-in.git");
  await choose(page, "Save");

  await expect(heading(page)).toHaveText("Name your site");
  await expect(card(page).getByRole("link", { name: "Edit site.yaml on GitHub" })).toHaveAttribute(
    "href",
    "https://github.com/someone/my-cycle-in/edit/main/site.yaml"
  );
  await choose(page, "Done, next");
  await expect(heading(page)).toHaveText("Your site is on its way");
  await expect(card(page).getByRole("link", { name: "https://someone.github.io/my-cycle-in/" })).toBeVisible();
  await expect(card(page)).toContainText("404");
  await expect(card(page).getByRole("link", { name: "Watch it build on GitHub" })).toHaveAttribute(
    "href",
    "https://github.com/someone/my-cycle-in/actions"
  );
  // With nothing edited there's no commit to start a build, so this starts it.
  await expect(card(page).getByRole("link", { name: "Start the first build on GitHub" })).toHaveAttribute(
    "href",
    "https://github.com/someone/my-cycle-in/actions/workflows/ci.yml"
  );
  // Check it, change it: edit site.yaml again from here, or go back to the naming step and forth.
  await expect(card(page).getByRole("link", { name: "Edit site.yaml again" })).toHaveAttribute(
    "href",
    "https://github.com/someone/my-cycle-in/edit/main/site.yaml"
  );
  await noViolations(page);
  await page.locator(".quickstart nav").getByRole("button", { name: "← Back" }).click();
  await expect(heading(page)).toHaveText("Name your site");
  await expect(card(page)).toContainText("take the # off the front");
  await expect(card(page)).toContainText("edit again, as often as you like");
  await noViolations(page);
  await choose(page, "Done, next");
  await expect(heading(page)).toHaveText("Your site is on its way");
  await choose(page, "Next");
  // W11: optional, a key for this device.
  await expect(heading(page)).toHaveText("Publish from cycle-in in one tap");
  await expect(card(page).getByRole("link", { name: "Make a key on GitHub" })).toHaveAttribute("href", /target_name=someone&/);
  await noViolations(page);
  await choose(page, "Not now");
  await expect(status(page)).toHaveText("Your public site: done. It's at https://someone.github.io/my-cycle-in/");

  // The address is in the log: after a reload it's still ticked, and Again picks up at naming the site.
  await page.reload();
  await page.locator(".top nav").getByRole("button", { name: "What next?" }).click();
  await expect(board(page).locator("li.done b")).toHaveText(["Use it on another device", "Start your public site"]);
  await board(page).getByRole("button", { name: "Again: Start your public site" }).click();
  // W20: with a site, it asks whether to change it or add another.
  await expect(heading(page)).toHaveText("Your public site");
  await noViolations(page);
  await choose(page, "Change my-cycle-in");
  await expect(heading(page)).toHaveText("Name your site");
  await page.locator(".quickstart nav").getByRole("button", { name: "← Back" }).click();
  await expect(card(page).getByLabel("Repo address")).toHaveValue("https://github.com/someone/my-cycle-in");
  // A Pages address works too, and replaces the old one.
  await card(page).getByLabel("Repo address").fill("https://someone.github.io/better-site/");
  await choose(page, "Save");
  await expect(card(page).getByRole("link", { name: "Edit site.yaml on GitHub" })).toHaveAttribute(
    "href",
    "https://github.com/someone/better-site/edit/main/site.yaml"
  );
  await page.locator(".quickstart nav").getByRole("button", { name: "Close" }).click();
  await expect(status(page)).toHaveText("Your public site: stopped. It's under What next? whenever you want it.");
});
