// Story W2: publish an item or a check-in as a post on your public site. Nothing is recorded until
// you say it's committed; the link opens GitHub's editor holding exactly the previewed file.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const pub = (page: Page) => page.locator("section.publish");
const status = (page: Page) => page.locator("#app p.status");

async function noViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

async function addItem(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Add item…" }).click();
  await page.locator('form[data-form="add"] input[name="name"]').fill("Cello");
  await page.locator('form[data-form="add"] input[name="category"]').fill("Music");
  await page.locator('form[data-form="add"] button[type="submit"]').click();
  await expect(page.getByRole("link", { name: "Cello" })).toBeVisible();
}

/** W1's address, through O11's address step. */
async function setSite(page: Page): Promise<void> {
  await page.locator(".top nav").getByRole("button", { name: "What next?" }).click();
  await page.getByRole("button", { name: /Start your public site/ }).click();
  const card = page.locator(".qs-card");
  await card.getByRole("button", { name: "Next" }).click();
  await card.getByRole("button", { name: "Done, next" }).click();
  await card.getByRole("button", { name: "Done, next" }).click();
  await card.getByLabel("Repo address").fill("https://github.com/someone/my-cycle-in");
  await card.getByRole("button", { name: "Save" }).click();
  await page.locator(".quickstart nav").getByRole("button", { name: "Close" }).click();
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
    localStorage.setItem("cycle-in.backup", JSON.stringify({ how: "email", plan: "weekly", last: { at: new Date().toISOString(), count: 999 } }));
  });
  await page.clock.install({ time: new Date("2026-12-14T09:05:00") });
  await page.goto("./");
  await addItem(page);
});

test("with no site yet, Publish says so and offers to start one", async ({ page }) => {
  await page.getByRole("link", { name: "Cello" }).click();
  await page.getByRole("button", { name: "Publish…" }).click();
  await expect(pub(page)).toContainText("you haven't started one yet");
  await pub(page).getByRole("button", { name: "Start your public site" }).click();
  await expect(page.locator(".qs-card").getByRole("heading").first()).toHaveText("Start your public site");
});

test("publish an item: the preview, GitHub's editor holding that file, and the post recorded once committed", async ({ page }) => {
  await setSite(page);
  await page.getByRole("link", { name: "Cello" }).click();
  await page.getByRole("button", { name: "Publish…" }).click();
  await expect(pub(page).getByLabel("Title")).toHaveValue("Cello");
  await pub(page).getByLabel("Video").fill("javascript:alert(1)");
  await pub(page).getByRole("button", { name: "Preview" }).click();
  await expect(pub(page).getByRole("alert")).toHaveText("The video is a web link, starting https://.");

  await pub(page).getByLabel("Video").fill("https://youtu.be/aqz-KE-bpKQ");
  await pub(page).getByLabel("Tags").fill("cello, technique, Cello");
  await pub(page).getByLabel("Notes").fill('Bar 12 clean at last.\n\n"Slow is smooth."');
  await pub(page).getByRole("button", { name: "Preview" }).click();

  await expect(pub(page).getByRole("heading")).toHaveText("This is what will be public");
  await expect(pub(page).locator("dd")).toHaveText([
    "Cello",
    "Music",
    "cello, technique",
    /^2026-12-14T09:05:\d{2}[+-]\d{2}:\d{2}$/,
    "https://youtu.be/aqz-KE-bpKQ",
    'Bar 12 clean at last.\n\n"Slow is smooth."',
  ]);
  await noViolations(page);
  const file = await pub(page).locator(".pub-file pre").textContent();
  expect(file).toMatch(/^---\nformat: 1\ntitle: "Cello"\ndate: "2026-12-14T09:05:\d{2}[+-]\d{2}:\d{2}"\nitem: "cello"\nitem_name: "Cello"\ncategory: "Music"\ntags: \["cello", "technique"\]\nvideo: "https:\/\/youtu.be\/aqz-KE-bpKQ"\n---\nBar 12 clean at last\.\n\n"Slow is smooth\."\n$/);
  const href = await pub(page).getByRole("link", { name: "Open GitHub to commit" }).getAttribute("href");
  const url = new URL(href ?? "");
  expect(`${url.origin}${url.pathname}`).toBe("https://github.com/someone/my-cycle-in/new/main");
  expect(url.searchParams.get("filename")).toBe("posts/2026-12-14-cello/index.md");
  expect(url.searchParams.get("value")).toBe(file);
  await expect(pub(page).getByRole("link", { name: "Open GitHub to commit" })).toHaveAttribute("target", "_blank");

  // Nothing is recorded by previewing; Edit goes back with what was typed.
  await pub(page).getByRole("button", { name: "Edit" }).click();
  await expect(pub(page).getByLabel("Tags")).toHaveValue("cello, technique, Cello");
  await pub(page).getByRole("button", { name: "Preview" }).click();
  await pub(page).getByRole("button", { name: "I've committed it" }).click();
  await expect(status(page)).toHaveText("Recorded. Your post will be at https://someone.github.io/my-cycle-in/posts/2026-12-14-cello/ in a minute or two.");
  const onSite = page.locator("section.panel", { has: page.getByRole("heading", { name: "on your site" }) });
  await expect(onSite.getByRole("link", { name: "Cello" })).toHaveAttribute("href", "https://someone.github.io/my-cycle-in/posts/2026-12-14-cello/");

  // The same item again, the same day: a new post in its own folder.
  await page.getByRole("button", { name: "Publish…" }).click();
  await pub(page).getByRole("button", { name: "Preview" }).click();
  await expect(pub(page).locator(".pub-file summary")).toHaveText("The file: posts/2026-12-14-cello-2/index.md");
  await pub(page).getByRole("button", { name: "Cancel" }).click();
  await expect(status(page)).toHaveText("Nothing published.");
  await page.reload();
  await expect(onSite.locator("li")).toHaveCount(1);
});

test("a check-in as its own post: its note and link start the post, and it's marked published", async ({ page }) => {
  await setSite(page);
  await page.getByRole("link", { name: "Cello" }).click();
  await page.getByRole("button", { name: "Add check-in…" }).click();
  const form = page.locator('form[data-form="checkin"]');
  await form.locator('input[name="link"]').fill("https://youtu.be/aqz-KE-bpKQ?t=90");
  await form.locator('input[name="notes"]').fill("bar 12 clean");
  await form.getByRole("button", { name: "Save check-in" }).click();
  await page.getByRole("button", { name: /^Publish Cello's check-in/ }).click();
  await expect(pub(page).getByRole("heading")).toHaveText("Publish this check-in");
  await expect(pub(page).getByLabel("Title")).toHaveValue("Cello: bar 12 clean");
  await expect(pub(page).getByLabel("Video")).toHaveValue("https://youtu.be/aqz-KE-bpKQ?t=90");
  await expect(pub(page).getByLabel("Notes")).toHaveValue("bar 12 clean");
  await pub(page).getByRole("button", { name: "Preview" }).click();
  await pub(page).getByRole("button", { name: "I've committed it" }).click();
  await expect(page.locator("ul.detlog:not(.posts) .chip", { hasText: "published" })).toHaveCount(1);
});

test("a post too long for a link: copy it, and GitHub's editor opens empty on the right file", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await setSite(page);
  await page.getByRole("link", { name: "Cello" }).click();
  await page.getByRole("button", { name: "Publish…" }).click();
  await pub(page).getByLabel("Notes").fill("é ".repeat(2400).trim());
  await pub(page).getByRole("button", { name: "Preview" }).click();
  await expect(pub(page)).toContainText("too long to carry in a link");
  const href = await pub(page).getByRole("link", { name: "Open GitHub's editor" }).getAttribute("href");
  const url = new URL(href ?? "");
  expect(url.searchParams.get("filename")).toBe("posts/2026-12-14-cello/index.md");
  expect(url.searchParams.has("value")).toBe(false);
  await pub(page).getByRole("button", { name: "Copy the post" }).click();
  await expect(status(page)).toHaveText("Copied. Paste it into GitHub's editor, then commit.");
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toBe(await pub(page).locator(".pub-file pre").textContent());
});
