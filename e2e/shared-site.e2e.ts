// Story W18 (ADR-0056, ADR-0057): sharing a site in an organization, and a partner joining it from
// the link in the message cycle-in writes.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { partOf } from "./partof";
import { openMore } from "./more";

const card = (page: Page) => page.locator(".qs-card");
const heading = (page: Page) => card(page).getByRole("heading").first();
const choose = (page: Page, name: string) => card(page).getByRole("button", { name, exact: true }).click();
const status = (page: Page) => page.locator("#app p.status");
const pub = (page: Page) => page.locator("section.publish");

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

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
    localStorage.setItem("cycle-in.backup", JSON.stringify({ how: "email", plan: "weekly", last: { at: new Date().toISOString(), count: 999 } }));
    // The clipboard, recorded rather than real, so Copy can be checked on every browser.
    const copied: string[] = [];
    Object.defineProperty(window, "copied", { value: copied });
    Object.defineProperty(navigator, "clipboard", { value: { writeText: (t: string) => (copied.push(t), Promise.resolve()) } });
    // No share sheet here, so the message is copied, as on a computer.
    Object.defineProperty(navigator, "share", { value: undefined });
  });
});

test("share a site: an organization, the site in it, your name and key, then the message for your partner", async ({ page }) => {
  await page.goto("./");
  await openMore(page);
  await page.locator(".top nav").getByRole("button", { name: "What next?" }).click();
  await page.getByRole("button", { name: "Start: Share a site with someone" }).click();
  await expect(heading(page)).toHaveText("Share a site with someone");
  await noViolations(page);
  await choose(page, "Next");

  await expect(heading(page)).toHaveText("Make a free organization");
  await expect(card(page).getByRole("link", { name: "Make an organization on GitHub" })).toHaveAttribute("href", "https://github.com/account/organizations/new?plan=free");
  await card(page).getByLabel("The organization's name").fill("our farm");
  await choose(page, "Next");
  await expect(card(page).getByRole("alert")).toContainText("isn't an organization's name");
  await card(page).getByLabel("The organization's name").fill("our-farm");
  await choose(page, "Next");

  await expect(heading(page)).toHaveText("Make your site's repo");
  // Public, as free Pages needs; an organization's new repo would start private.
  await expect(card(page).getByRole("link", { name: "Open the template on GitHub" })).toHaveAttribute("href", /&visibility=public&owner=our-farm$/);
  // A phone may drop the page while you're on GitHub: it picks up on the same step, organization and all.
  await page.reload();
  await expect(heading(page)).toHaveText("Make your site's repo");
  await expect(card(page).getByRole("link", { name: "Open the template on GitHub" })).toHaveAttribute("href", /&owner=our-farm$/);
  await choose(page, "Done, next");
  await choose(page, "Done, next"); // Pages
  await card(page).getByLabel("Repo address").fill("https://github.com/our-farm/meadow");
  await card(page).getByLabel("Your name on posts").fill("Ryan");
  await choose(page, "Save");
  await expect(heading(page)).toHaveText("Name your site");
  await choose(page, "Done, next");
  await choose(page, "Next"); // ready
  await expect(heading(page)).toHaveText("Publish from cycle-in in one tap");
  await choose(page, "Not now");

  await expect(heading(page)).toHaveText("Invite your partner");
  // Members can only read until this is changed, so a partner's key couldn't publish.
  await expect(card(page).getByRole("link", { name: "Open Member privileges" })).toHaveAttribute("href", "https://github.com/organizations/our-farm/settings/member_privileges");
  await expect(card(page).getByRole("link", { name: "Open People on GitHub" })).toHaveAttribute("href", "https://github.com/orgs/our-farm/people");
  await expect(card(page).locator(".qs-message")).toContainText("/?join=our-farm%2Fmeadow");
  await expect(card(page).locator(".qs-message")).toContainText("https://our-farm.github.io/meadow/");
  await expect(card(page).getByRole("button", { name: "Share the message" })).toHaveCount(0);
  // The message wraps within the card, so the page never scrolls sideways on a phone.
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const box = await card(page).locator(".qs-message").boundingBox();
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(360);
  await noViolations(page);
  await choose(page, "Copy the message");
  await expect(card(page).getByRole("status")).toHaveText("Message copied. Paste it into an email or a text to your partner.");
  const copied = await page.evaluate(() => (window as unknown as { copied: string[] }).copied);
  expect(copied).toEqual([await card(page).locator(".qs-message").textContent()]);
  await choose(page, "Done");
  await expect(status(page)).toHaveText("Your shared site: https://our-farm.github.io/meadow/");
  // Finished, it isn't brought back.
  await page.reload();
  await expect(page.locator(".qs-card")).toHaveCount(0);

  // The message again, later: Share a site, again, offers to invite someone to it.
  await openMore(page);
  await page.locator(".top nav").getByRole("button", { name: "What next?" }).click();
  await page.getByRole("button", { name: /Share a site with someone/ }).click();
  await expect(heading(page)).toHaveText("Share a site with someone");
  await noViolations(page);
  await choose(page, "Invite someone to meadow");
  await expect(heading(page)).toHaveText("Invite your partner");
  await expect(card(page).locator(".qs-message")).toContainText("/?join=our-farm%2Fmeadow");
  // Members can only read until this is changed, so a partner's key couldn't publish.
  await expect(card(page).getByRole("link", { name: "Open Member privileges" })).toHaveAttribute("href", "https://github.com/organizations/our-farm/settings/member_privileges");
  await expect(card(page).getByRole("link", { name: "Open People on GitHub" })).toHaveAttribute("href", "https://github.com/orgs/our-farm/people");
});

test("join from the link: the site filled in, your name, and posts signed with it", async ({ page }) => {
  await page.goto("./?join=our-farm%2Fmeadow");
  await expect(heading(page)).toHaveText("Join a shared site");
  await expect(card(page)).toContainText("our-farm shared meadow with you.");
  // The link's part is taken off the address.
  expect(new URL(page.url()).search).toBe("");
  await noViolations(page);
  await choose(page, "I've joined");
  await expect(heading(page)).toHaveText("The shared site, and your name");
  await expect(card(page).getByLabel("Repo address")).toHaveValue("https://github.com/our-farm/meadow");
  await card(page).getByLabel("Your name on posts").fill("Sam");
  await choose(page, "Save");
  await expect(heading(page)).toHaveText("Publish from cycle-in in one tap");
  await choose(page, "Not now");
  await expect(status(page)).toHaveText("Joined: https://our-farm.github.io/meadow/");

  await addItem(page);
  await page.getByRole("link", { name: "Cello" }).click();
  await page.getByRole("button", { name: "Create a post…" }).click();
  await pub(page).getByRole("button", { name: "Preview" }).click();
  expect(await pub(page).locator(".pub-file pre").textContent()).toMatch(/^---\nformat: 2\nauthor: "Sam"\n/);
  await expect(pub(page).getByRole("link", { name: "Open GitHub to commit" })).toHaveAttribute("href", /^https:\/\/github\.com\/our-farm\/meadow\/new\/main\?/);
});

test("a join link for a site that's already yours goes straight to your name, adding nothing", async ({ page }) => {
  await page.goto("./?join=our-farm%2Fmeadow");
  await choose(page, "I've joined");
  await card(page).getByLabel("Your name on posts").fill("Sam");
  await choose(page, "Save");
  await choose(page, "Not now");
  await page.goto("./?join=our-farm%2Fmeadow");
  await expect(heading(page)).toHaveText("The shared site, and your name");
  await expect(card(page).getByLabel("Your name on posts")).toHaveValue("Sam");
  await card(page).getByLabel("Your name on posts").fill("Sam K");
  await choose(page, "Save");
  await choose(page, "Not now");
  // Still one site: Start your public site offers to change just it.
  await openMore(page);
  await page.locator(".top nav").getByRole("button", { name: "What next?" }).click();
  await page.getByRole("button", { name: /Start your public site/ }).click();
  await expect(card(page).getByRole("button", { name: /^Change / })).toHaveText(["Change meadow"]);
});
