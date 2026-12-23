// Story W10 (ADR-0051): save a post for later, or just for me. The words are in the log, the photos
// in the photos backup.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Browser, Page, TestInfo } from "@playwright/test";
import { partOf } from "./partof";
import { openMore } from "./more";

const pub = (page: Page) => page.locator("section.publish");
const saved = (page: Page) => page.getByRole("region", { name: "saved posts" });
const status = (page: Page) => page.locator("#app p.status");
const dialog = (page: Page) => page.locator("dialog.bgd");
const PHOTO = "public/backgrounds/animal-3.jpg";

async function noViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

/** A device of its own, in the project's own size and colours. */
async function device(browser: Browser, info: TestInfo): Promise<Page> {
  const { baseURL, colorScheme, viewport, isMobile, hasTouch } = info.project.use;
  const ctx = await browser.newContext({
    reducedMotion: "reduce",
    ...(baseURL !== undefined ? { baseURL } : {}),
    ...(colorScheme !== undefined ? { colorScheme } : {}),
    ...(viewport !== undefined ? { viewport } : {}),
    ...(isMobile !== undefined ? { isMobile } : {}),
    ...(hasTouch !== undefined ? { hasTouch } : {}),
  });
  await ctx.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
    localStorage.setItem("cycle-in.backup", JSON.stringify({ how: "folder", plan: "weekly", last: { at: new Date().toISOString(), count: 999 } }));
  });
  const page = await ctx.newPage();
  await page.goto("./");
  return page;
}

async function addItem(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: "Add item…" }).click();
  await page.locator('form[data-form="add"] input[name="name"]').fill(name);
  await partOf(page.locator('form[data-form="add"]'), "Music");
  await page.locator('form[data-form="add"] button[type="submit"]').click();
  await expect(page.getByRole("link", { name, exact: true })).toBeVisible();
}

/** A log with a site in it, as another device would bring it. */
async function withSite(page: Page): Promise<void> {
  const events = [{ id: "site-1", at: "2026-12-01T10:00:00.000Z", v: 1, kind: "site-set", repo: "https://github.com/someone/my-cycle-in" }];
  await page.locator("#import-file").setInputFiles({
    name: "site.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ format: "cycle-in-events", bundleVersion: 1, exportedAt: "2026-12-01T10:00:00.000Z", events })),
  });
  await expect(status(page)).toContainText("imported 1 new");
}

const photosKept = (page: Page): Promise<number> =>
  page.evaluate(
    () =>
      new Promise<number>((resolve, reject) => {
        const open = indexedDB.open("cycle-in-post-photos");
        open.onerror = () => { reject(new Error("no database")); };
        open.onsuccess = () => {
          const n = open.result.transaction("photos").objectStore("photos").count();
          n.onsuccess = () => {
            open.result.close();
            resolve(n.result);
          };
        };
      })
  );

const width = (page: Page): Promise<number> =>
  pub(page).locator(".pub-photo img").first().evaluate((i: HTMLImageElement) => i.decode().then(() => i.naturalWidth));

test("with no site, a post is saved just for me, changed, and deleted", async ({ browser }, info) => {
  const page = await device(browser, info);
  await addItem(page, "Beatrice");
  await page.getByRole("link", { name: "Beatrice", exact: true }).click();
  await page.getByRole("button", { name: "Create a post…" }).click();
  await pub(page).getByLabel("Title").fill("Beatrice walked");
  await pub(page).getByLabel("Notes").fill("All the way to the park.");
  await pub(page).getByLabel("Tags").fill("dogs, walks");
  await pub(page).getByLabel("Add photos").setInputFiles(PHOTO);
  await expect(pub(page).locator(".pub-photo img")).toBeVisible();
  // What a photo shows can wait until it's published.
  await pub(page).getByRole("button", { name: "Save", exact: true }).click();
  await expect(status(page)).toHaveText("Saved, not published. It's under saved posts on Beatrice's page.");
  await expect(pub(page)).toHaveCount(0);
  await expect(saved(page).locator("li")).toHaveCount(1);
  await expect(saved(page)).toContainText("Beatrice walked");
  await expect(saved(page)).toContainText("1 photo");
  await noViolations(page);

  // All of it's there after a reload, and closing it untouched leaves nothing unfinished.
  await page.reload();
  const open = saved(page).getByRole("button", { name: /^Open the saved post Beatrice walked/ });
  await open.click();
  await expect(pub(page).getByLabel("Notes")).toHaveValue("All the way to the park.");
  await expect(pub(page).getByLabel("Tags")).toHaveValue("dogs, walks");
  expect(await width(page)).toBe(1600);
  await noViolations(page);
  await page.getByRole("link", { name: "← board" }).click();
  await expect(page.getByRole("region", { name: "Unfinished post" })).toHaveCount(0);
  await page.getByRole("link", { name: "Beatrice", exact: true }).click();

  // A change given up leaves it as it was, its photo too; a change saved is still one post.
  await open.click();
  await pub(page).getByRole("button", { name: "Remove photo 1" }).click();
  await pub(page).getByLabel("Notes").fill("Never mind.");
  await pub(page).getByRole("button", { name: "Close" }).click();
  await expect(status(page)).toHaveText("Closed. The saved post is as you last saved it.");
  await open.click();
  await expect(pub(page).getByLabel("Notes")).toHaveValue("All the way to the park.");
  expect(await width(page)).toBe(1600);
  await pub(page).getByLabel("Title").fill("Beatrice walked far");
  await pub(page).getByRole("button", { name: "Save changes" }).click();
  await expect(saved(page).locator("li")).toHaveCount(1);
  await expect(saved(page)).toContainText("Beatrice walked far");

  // Delete asks first, says what stays, and lets go of the photo.
  await saved(page).getByRole("button", { name: /^Open the saved post/ }).click();
  await pub(page).getByRole("button", { name: "Delete…" }).click();
  await expect(pub(page)).toContainText("Its words stay in cycle-in's log and in your backups");
  await noViolations(page);
  await pub(page).getByRole("button", { name: "Keep it" }).click();
  await pub(page).getByRole("button", { name: "Delete…" }).click();
  expect(await photosKept(page)).toBe(1);
  await pub(page).getByRole("button", { name: "Delete it" }).click();
  await expect(status(page)).toHaveText("Deleted. Its words stay in the log and in your backups.");
  await expect(saved(page)).toHaveCount(0);
  await expect.poll(() => photosKept(page)).toBe(0);
  await page.reload();
  await expect(page.getByRole("button", { name: "Create a post…" })).toBeVisible();
  await expect(saved(page)).toHaveCount(0);
});

test("saved from its preview, published later, and then it's only on the site", async ({ browser }, info) => {
  const page = await device(browser, info);
  await withSite(page);
  await addItem(page, "Cello");
  await page.getByRole("link", { name: "Cello", exact: true }).click();
  await page.getByRole("button", { name: "Create a post…" }).click();
  await pub(page).getByLabel("Notes").fill("New bow.");
  await pub(page).getByLabel("Add photos").setInputFiles(PHOTO);
  await pub(page).getByLabel("What photo 1 shows").fill("The bow");
  await pub(page).getByRole("button", { name: "Preview" }).click();
  await pub(page).getByRole("button", { name: "Save for later" }).click();
  await expect(saved(page)).toContainText("Cello");
  await expect(page.getByRole("heading", { name: "on your site" })).toHaveCount(0);

  await page.reload();
  await saved(page).getByRole("button", { name: /^Open the saved post Cello/ }).click();
  await pub(page).getByRole("button", { name: "Preview" }).click();
  // Dropped by the phone while on GitHub: still that saved post.
  await page.reload();
  await pub(page).getByRole("button", { name: "I've committed it" }).click();
  await expect(status(page)).toContainText("Recorded.");
  await expect(page.getByRole("heading", { name: "on your site" })).toBeVisible();
  await expect(saved(page)).toHaveCount(0);
  await expect.poll(() => photosKept(page)).toBe(0);
});

test("on another device: the words with the data, the photos with the photos backup, in either order", async ({ browser }, info) => {
  const a = await device(browser, info);
  await withSite(a);
  await addItem(a, "Cello");
  await a.getByRole("link", { name: "Cello", exact: true }).click();
  await a.getByRole("button", { name: "Create a post…" }).click();
  await pub(a).getByLabel("Notes").fill("New bow.");
  await pub(a).getByLabel("Add photos").setInputFiles(PHOTO);
  await pub(a).getByLabel("What photo 1 shows").fill("The bow");
  await pub(a).getByRole("button", { name: "Save for later" }).click();

  await saved(a).getByRole("button", { name: "Photos backup…" }).click();
  await expect(dialog(a)).toContainText("Your photos changed. Back them up?");
  const photosFile = a.waitForEvent("download");
  await dialog(a).getByRole("button", { name: "Back up photos" }).click();
  const photos = info.outputPath("photos.json");
  await (await photosFile).saveAs(photos);
  await expect(dialog(a).getByRole("status")).toContainText("Backed up 1 photo from saved posts in one file");
  await expect(dialog(a).getByText("Your photos changed. Back them up?")).toBeHidden();
  await dialog(a).getByRole("button", { name: "Close" }).click();
  await a.getByRole("link", { name: "← board" }).click();
  const dataFile = a.waitForEvent("download");
  await openMore(a);
  await a.locator(".top nav").getByRole("button", { name: "Back up", exact: true }).click();
  const now = a.getByRole("button", { name: "Back up now" });
  if (await now.isVisible()) await now.click();
  const data = info.outputPath("data.json");
  await (await dataFile).saveAs(data);

  // The data first: the post is there, and says its photo isn't.
  const b = await device(browser, info);
  await b.locator("#import-file").setInputFiles(data);
  await b.getByRole("link", { name: "Cello", exact: true }).click();
  await saved(b).getByRole("button", { name: /^Open the saved post/ }).click();
  await expect(pub(b)).toContainText("not on this device");
  await noViolations(b);
  await pub(b).getByRole("button", { name: "Preview" }).click();
  await expect(pub(b).getByRole("alert")).toContainText("aren't on this device");
  // A change saved here keeps the photo's place.
  await pub(b).getByLabel("Notes").fill("New bow, at last.");
  await pub(b).getByRole("button", { name: "Save changes" }).click();
  await saved(b).getByRole("button", { name: "Photos backup…" }).click();
  await dialog(b).locator('input[data-bg="import"]').setInputFiles(photos);
  await expect(dialog(b).getByRole("status")).toContainText("Added 1 photo for saved posts.");
  await expect(dialog(b).getByText("Your photos changed. Back them up?")).toBeHidden();
  await dialog(b).getByRole("button", { name: "Close" }).click();
  await saved(b).getByRole("button", { name: /^Open the saved post/ }).click();
  expect(await width(b)).toBe(1600);
  await pub(b).getByRole("button", { name: "Preview" }).click();
  await expect(pub(b).getByRole("heading")).toHaveText("This is what will be public");

  // The photos first, and a reload, before the log that names them.
  const c = await device(browser, info);
  await c.locator("#import-file").setInputFiles(photos);
  await expect(dialog(c).getByRole("status")).toContainText("Added 1 photo for saved posts.");
  await c.reload();
  await c.locator("#import-file").setInputFiles(data);
  await c.getByRole("link", { name: "Cello", exact: true }).click();
  await saved(c).getByRole("button", { name: /^Open the saved post/ }).click();
  expect(await width(c)).toBe(1600);
});

test("one at a time: an unfinished post can be saved on the way to another", async ({ browser }, info) => {
  const page = await device(browser, info);
  await withSite(page);
  await addItem(page, "Cello");
  await addItem(page, "Viola");
  await page.getByRole("link", { name: "Cello", exact: true }).click();
  await page.getByRole("button", { name: "Create a post…" }).click();
  await pub(page).getByLabel("Notes").fill("About the cello.");
  await pub(page).getByRole("button", { name: "Save for later" }).click();
  await page.getByRole("link", { name: "← board" }).click();
  await page.getByRole("link", { name: "Viola", exact: true }).click();
  await page.getByRole("button", { name: "Create a post…" }).click();
  await pub(page).getByLabel("Notes").fill("About the viola.");
  await page.getByRole("link", { name: "← board" }).click();
  await expect(page.getByRole("region", { name: "Unfinished post" }).getByRole("button", { name: "Save for later" })).toBeVisible();
  await noViolations(page);

  await page.getByRole("link", { name: "Cello", exact: true }).click();
  await saved(page).getByRole("button", { name: /^Open the saved post/ }).click();
  await expect(pub(page)).toContainText("You have an unfinished post");
  await noViolations(page);
  await pub(page).getByRole("button", { name: "Save it, and go on to “Cello”" }).click();
  await expect(pub(page).getByLabel("Notes")).toHaveValue("About the cello.");
  await pub(page).getByRole("button", { name: "Close" }).click();
  await page.getByRole("link", { name: "← board" }).click();
  await expect(page.getByRole("region", { name: "Unfinished post" })).toHaveCount(0);
  await page.getByRole("link", { name: "Viola", exact: true }).click();
  await expect(saved(page).locator("li")).toHaveCount(1);
});

test("a post about a category is on its focus page, and opens in sight without scripted scrolling", async ({ browser }, info) => {
  const page = await device(browser, info);
  // UAT finding 34: iPhones may not scroll when a page asks.
  await page.addInitScript(() => {
    Element.prototype.scrollIntoView = () => undefined;
  });
  await page.reload();
  const entry = (n: number): object => ({ id: `t${String(n)}`, at: `2026-12-01T10:${String(n).padStart(2, "0")}:00.000Z`, v: 1, kind: "time-logged", entryId: `l${String(n)}`, category: "Music", minutes: 5 });
  const events = [{ id: "i1", at: "2026-12-01T09:00:00.000Z", v: 1, kind: "item-added", item: { id: "cello", name: "Cello", category: "Music", cadence: { kind: "daily" } } }, ...Array.from({ length: 20 }, (_, i) => entry(i))];
  await page.locator("#import-file").setInputFiles({ name: "log.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ format: "cycle-in-events", bundleVersion: 1, exportedAt: "2026-12-01T10:00:00.000Z", events })) });
  await expect(status(page)).toContainText("imported 21 new");
  await page.evaluate(() => {
    location.hash = "#focus/Music";
  });
  await page.getByRole("button", { name: "Entries options" }).click();
  await page.getByRole("button", { name: "Create a post…" }).click();
  await page.getByRole("button", { name: /^Create post about .*Music/ }).first().click();
  await pub(page).getByLabel("Notes").fill("A good month.");
  await pub(page).getByRole("button", { name: "Save", exact: true }).click();
  await expect(status(page)).toHaveText("Saved, not published. It's under saved posts on Music's focus page.");
  await saved(page).getByRole("button", { name: /^Open the saved post Music/ }).click();
  await expect(pub(page).getByLabel("Notes")).toHaveValue("A good month.");
  await expect(pub(page).getByRole("heading")).toBeInViewport();
});

// Story W14 (Ryan, 2026-12-19): "a way to see all saved posts from the Home Screen".
test("every saved post is a tap from the board, says what it's about, and opens there", async ({ browser }, info) => {
  const page = await device(browser, info);
  await addItem(page, "Cello");
  await addItem(page, "Viola");
  const link = page.locator(".top nav").getByRole("link", { name: /^Saved posts/ });
  await expect(link).toHaveCount(0);
  for (const [item, title] of [["Cello", "New bow"], ["Viola", "Old strings"]] as const) {
    await page.getByRole("link", { name: item, exact: true }).click();
    await page.getByRole("button", { name: "Create a post…" }).click();
    await pub(page).getByLabel("Title").fill(title);
    await pub(page).getByRole("button", { name: "Save", exact: true }).click();
    await expect(saved(page)).toContainText(title);
    await page.getByRole("link", { name: "← board" }).click();
  }
  await openMore(page);
  await expect(link).toHaveText("Saved posts (2)");
  await noViolations(page);
  await link.click();
  await expect(saved(page).locator("li .what")).toHaveText(["Old strings about Viola", "New bow about Cello"]);
  await noViolations(page);
  // A tap anywhere on the row opens it, not only on its title; the keyboard has the title.
  await expect(saved(page).getByRole("button", { name: "open", exact: true })).toHaveCount(0);
  await saved(page).locator("li", { hasText: "New bow" }).locator(".when").click();
  await expect(pub(page).getByLabel("Title")).toHaveValue("New bow");
  await expect(pub(page).getByRole("heading")).toBeInViewport();
  await noViolations(page);

  // Dropped by the phone part way: it comes back here.
  await pub(page).getByLabel("Title").fill("New bow, at last");
  await page.reload();
  await expect(pub(page).getByLabel("Title")).toHaveValue("New bow, at last");
  await pub(page).getByRole("button", { name: "Save changes" }).click();
  await expect(saved(page).locator("li .what")).toHaveText(["New bow, at last about Cello", "Old strings about Viola"]);
  await saved(page).getByRole("button", { name: /^Open the saved post Old strings/ }).press("Enter");
  await expect(pub(page).getByLabel("Title")).toHaveValue("Old strings");
  await pub(page).getByRole("button", { name: "Close" }).click();
  await saved(page).getByRole("link", { name: "Viola" }).click();
  await expect(page).toHaveURL(/#item\//);
  await page.goBack();
  for (let left = 2; left > 0; left--) {
    await expect(saved(page).locator("li")).toHaveCount(left);
    await saved(page).getByRole("button", { name: /^Open the saved post/ }).first().click();
    await pub(page).getByRole("button", { name: "Delete…" }).click();
    await pub(page).getByRole("button", { name: "Delete it" }).click();
  }
  await expect(page.locator(".board")).toContainText("No saved posts.");
  await noViolations(page);
  await page.getByRole("link", { name: "← board" }).click();
  await expect(link).toHaveCount(0);
});
