// Story W2: publish an item or a check-in as a post on your public site. Nothing is recorded until
// you say it's committed; the link opens GitHub's editor holding exactly the previewed file.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { partOf } from "./partof";
import { openMore } from "./more";

const pub = (page: Page) => page.locator("section.publish");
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

/** W1's address, through O11's address step. */
async function setSite(page: Page, author = ""): Promise<void> {
  await openMore(page);
  await page.locator(".top nav").getByRole("button", { name: "What next?" }).click();
  await page.getByRole("button", { name: /Start your public site/ }).click();
  const card = page.locator(".qs-card");
  await card.getByRole("button", { name: "Next" }).click();
  await card.getByRole("button", { name: "Done, next" }).click();
  await card.getByRole("button", { name: "Done, next" }).click();
  await card.getByLabel("Repo address").fill("https://github.com/someone/my-cycle-in");
  if (author !== "") await card.getByLabel("Your name on posts").fill(author);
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

test("with no site yet, a post can be saved, and the form offers to start one", async ({ page }) => {
  await page.getByRole("link", { name: "Cello" }).click();
  await page.getByRole("button", { name: "Create a post…" }).click();
  await expect(pub(page).getByRole("heading")).toHaveText("Post about “Cello”");
  await expect(pub(page)).toContainText("To publish, you'll need a public site");
  await expect(pub(page).getByRole("button", { name: "Preview" })).toHaveCount(0);
  await noViolations(page);
  await pub(page).getByRole("button", { name: "Start your public site" }).click();
  await expect(page.locator(".qs-card").getByRole("heading").first()).toHaveText("Start your public site");
});

test("with your name beside the site's address, a post is format 2 and signed with it (W19)", async ({ page }) => {
  await setSite(page, "  Sam   Partner ");
  await page.getByRole("link", { name: "Cello" }).click();
  await page.getByRole("button", { name: "Create a post…" }).click();
  await pub(page).getByRole("button", { name: "Preview" }).click();
  const file = await pub(page).locator(".pub-file pre").textContent();
  expect(file).toMatch(/^---\nformat: 2\nauthor: "Sam Partner"\ntitle: "Cello"\n/);
  // It's kept: the address step shows it again, and an empty field takes it off.
  await page.getByRole("link", { name: "← board" }).click();
  await openMore(page);
  await page.locator(".top nav").getByRole("button", { name: "What next?" }).click();
  // With a site already, it asks which (W20); changing it picks up at naming it; Back is the address.
  await page.getByRole("button", { name: /Start your public site/ }).click();
  const card = page.locator(".qs-card");
  await card.getByRole("button", { name: "Change my-cycle-in" }).click();
  await expect(card.getByRole("heading").first()).toHaveText("Name your site");
  await page.locator(".quickstart nav").getByRole("button", { name: "← Back" }).click();
  await expect(card.getByLabel("Your name on posts")).toHaveValue("Sam Partner");
  await noViolations(page);
  await card.getByLabel("Your name on posts").fill("x".repeat(81));
  await expect(card.getByLabel("Your name on posts")).toHaveValue("x".repeat(80));
  await card.getByLabel("Your name on posts").fill("");
  await card.getByRole("button", { name: "Save" }).click();
  await page.locator(".quickstart nav").getByRole("button", { name: "Close" }).click();
  await page.getByRole("link", { name: "Cello" }).click();
  await page.getByRole("button", { name: "Create a post…" }).click();
  // The unfinished post opens at its preview, written afresh: no name now, so format 1.
  await page.getByRole("button", { name: "Continue that one" }).click();
  await expect(pub(page).getByRole("heading")).toHaveText("This is what will be public");
  expect(await pub(page).locator(".pub-file pre").textContent()).toMatch(/^---\nformat: 1\ntitle: "Cello"\n/);
});

test("a second site (W20): added from Start your public site again, picked in the form, and remembered for the item", async ({ page }) => {
  await setSite(page);
  // Again, with a site: add another, with your name on it.
  await openMore(page);
  await page.locator(".top nav").getByRole("button", { name: "What next?" }).click();
  await page.getByRole("button", { name: /Start your public site/ }).click();
  const card = page.locator(".qs-card");
  await card.getByRole("button", { name: "Add another site" }).click();
  await card.getByRole("button", { name: "Next" }).click();
  await card.getByRole("button", { name: "Done, next" }).click();
  await card.getByRole("button", { name: "Done, next" }).click();
  await expect(card.getByLabel("Repo address")).toHaveValue("");
  await card.getByLabel("Repo address").fill("https://github.com/someone/my-cycle-in");
  await card.getByRole("button", { name: "Save" }).click();
  await expect(card.getByRole("alert")).toHaveText("That's already one of your sites.");
  await card.getByLabel("Repo address").fill("https://github.com/us/ours");
  await card.getByLabel("Your name on posts").fill("Sam");
  await card.getByRole("button", { name: "Save" }).click();
  await page.locator(".quickstart nav").getByRole("button", { name: "Close" }).click();

  // The form offers both, starting on the first; the second is picked.
  await page.getByRole("link", { name: "Cello" }).click();
  await page.getByRole("button", { name: "Create a post…" }).click();
  await expect(pub(page).getByLabel("Site").locator("option")).toHaveText(["my-cycle-in", "ours"]);
  await expect(pub(page).getByLabel("Site")).toHaveValue("first");
  await noViolations(page);
  await pub(page).getByLabel("Site").selectOption({ label: "ours" });
  await pub(page).getByRole("button", { name: "Preview" }).click();
  expect(await pub(page).locator(".pub-file pre").textContent()).toMatch(/^---\nformat: 2\nauthor: "Sam"\n/);
  const href = await pub(page).getByRole("link", { name: "Open GitHub to commit" }).getAttribute("href");
  expect(href).toMatch(/^https:\/\/github\.com\/us\/ours\/new\/main\?/);
  await pub(page).getByRole("button", { name: "I've committed it" }).click();
  await expect(status(page)).toContainText("https://us.github.io/ours/posts/2026-12-14-cello/");
  // The post is listed with the site it went to.
  const posts = page.locator("ul.posts li");
  await expect(posts).toContainText(["on ours"]);
  await expect(posts.getByRole("link", { name: "Cello" })).toHaveAttribute("href", "https://us.github.io/ours/posts/2026-12-14-cello/");

  // The item's next post starts on the site its last one went to.
  await page.getByRole("button", { name: "Create a post…" }).click();
  await expect(pub(page).getByLabel("Site")).toHaveValue("site-2");
});

test("the site picked is kept with an unfinished post and a saved one (W20)", async ({ page }) => {
  await setSite(page);
  await openMore(page);
  await page.locator(".top nav").getByRole("button", { name: "What next?" }).click();
  await page.getByRole("button", { name: /Start your public site/ }).click();
  const card = page.locator(".qs-card");
  await card.getByRole("button", { name: "Add another site" }).click();
  await card.getByRole("button", { name: "Next" }).click();
  await card.getByRole("button", { name: "Done, next" }).click();
  await card.getByRole("button", { name: "Done, next" }).click();
  await card.getByLabel("Repo address").fill("https://github.com/us/ours");
  await card.getByRole("button", { name: "Save" }).click();
  await page.locator(".quickstart nav").getByRole("button", { name: "Close" }).click();

  await page.getByRole("link", { name: "Cello" }).click();
  await page.getByRole("button", { name: "Create a post…" }).click();
  await pub(page).getByLabel("Site").selectOption({ label: "ours" });
  await pub(page).getByLabel("Notes").fill("New bow.");
  // Dropped by the phone: the unfinished post comes back on the site picked.
  await page.reload();
  await expect(pub(page).getByLabel("Site")).toHaveValue("site-2");
  // Saved for later and opened again, the same.
  await pub(page).getByRole("button", { name: "Save for later" }).click();
  // Kept once it shows; a reload before then could beat the save.
  const open = page.getByRole("button", { name: /^Open the saved post Cello/ });
  await expect(open).toBeVisible();
  await page.reload();
  await open.click();
  await expect(pub(page).getByLabel("Site")).toHaveValue("site-2");
});

test("publish an item: the preview, GitHub's editor holding that file, and the post recorded once committed", async ({ page }) => {
  await setSite(page);
  await page.getByRole("link", { name: "Cello" }).click();
  await page.getByRole("button", { name: "Create a post…" }).click();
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
    /^Dec 14, 2026,? 9:05\s?AM$/,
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
  // The steps are numbered, and the next one to press is the primary button (design pass, 2026-12-23).
  const committed = pub(page).getByRole("button", { name: "I've committed it" });
  const github = pub(page).getByRole("link", { name: "Open GitHub to commit" });
  await expect(github).toHaveClass(/primary/);
  await expect(committed).not.toHaveClass(/primary/);
  await github.evaluate((a) => {
    a.addEventListener("click", (e) => {
      e.preventDefault();
    });
  }); // no new tab here
  await github.click();
  await expect(committed).toHaveClass(/primary/);
  await expect(github).not.toHaveClass(/primary/);

  // Nothing is recorded by previewing; Edit goes back with what was typed.
  await pub(page).getByRole("button", { name: "Edit" }).click();
  await expect(pub(page).getByLabel("Tags")).toHaveValue("cello, technique, Cello");
  await pub(page).getByRole("button", { name: "Preview" }).click();
  await pub(page).getByRole("button", { name: "I've committed it" }).click();
  await expect(status(page)).toHaveText("Recorded. Your post will be at https://someone.github.io/my-cycle-in/posts/2026-12-14-cello/ in a minute or two. Details");
  const onSite = page.locator("section.panel", { has: page.getByRole("heading", { name: "on your site" }) });
  await expect(onSite.getByRole("link", { name: "Cello" })).toHaveAttribute("href", "https://someone.github.io/my-cycle-in/posts/2026-12-14-cello/");

  // The same item again, the same day: a new post in its own folder.
  await page.getByRole("button", { name: "Create a post…" }).click();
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
  await page.getByRole("button", { name: "Log time…" }).click();
  const form = page.locator('form[data-form="checkin"]');
  await form.locator('input[name="link"]').fill("https://youtu.be/aqz-KE-bpKQ?t=90");
  await form.locator('input[name="notes"]').fill("bar 12 clean");
  await form.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByRole("button", { name: /^Create post about Cello's check-in/ }).click();
  await expect(pub(page).getByRole("heading")).toHaveText("Post about this check-in");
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
  await page.getByRole("button", { name: "Create a post…" }).click();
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

/** A real photo with location in it: an Exif block whose GPS entry says "N", and a marker comment. */
function photoWithLocation(): Buffer {
  const jpg = readFileSync("public/backgrounds/animal-3.jpg");
  // TIFF, little-endian: IFD0 holds one entry, GPSInfo (0x8825), pointing at a GPS IFD holding
  // GPSLatitudeRef (0x0001) = "N".
  const tiff = Buffer.from([
    0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00,
    0x01, 0x00, 0x25, 0x88, 0x04, 0x00, 0x01, 0x00, 0x00, 0x00, 0x1a, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x01, 0x00, 0x01, 0x00, 0x02, 0x00, 0x02, 0x00, 0x00, 0x00, 0x4e, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
  ]);
  const exif = Buffer.concat([Buffer.from("Exif\0\0", "latin1"), tiff, Buffer.from("SECRET-LOCATION-47.6N", "latin1")]);
  const app1 = Buffer.concat([Buffer.from([0xff, 0xe1, (exif.length + 2) >> 8, (exif.length + 2) & 0xff]), exif]);
  return Buffer.concat([jpg.subarray(0, 2), app1, jpg.subarray(2)]);
}

test("photos: cleaned on the device, described, and saved with the post for one upload commit", async ({ page }) => {
  const raw = photoWithLocation();
  expect(raw.includes("SECRET-LOCATION")).toBe(true);
  await setSite(page);
  await page.getByRole("link", { name: "Cello" }).click();
  await page.getByRole("button", { name: "Create a post…" }).click();
  await pub(page).getByLabel("Notes").fill("New bow.");
  await pub(page).getByLabel("Add photos").setInputFiles([
    { name: "IMG_0042.jpg", mimeType: "image/jpeg", buffer: raw },
    { name: "IMG_0043.jpg", mimeType: "image/jpeg", buffer: raw },
  ]);
  await expect(pub(page).locator(".pub-photo")).toHaveCount(2);
  // What was typed survives the photos arriving.
  await expect(pub(page).getByLabel("Notes")).toHaveValue("New bow.");
  await pub(page).getByRole("button", { name: "Remove photo 2" }).click();
  await expect(pub(page).locator(".pub-photo")).toHaveCount(1);
  await pub(page).getByRole("button", { name: "Preview" }).click();
  // The browser asks for the description first (required); with it blank and the check skipped,
  // cycle-in asks too.
  await pub(page).locator("form").evaluate((f) => {
    f.setAttribute("novalidate", "");
  });
  await pub(page).getByRole("button", { name: "Preview" }).click();
  await expect(pub(page).getByRole("alert")).toHaveText("Say what photo 1 shows, for people who can't see it.");
  await pub(page).getByLabel("What photo 1 shows").fill("The new bow on the music stand");
  await pub(page).getByRole("button", { name: "Preview" }).click();

  await expect(pub(page).getByRole("heading")).toHaveText("This is what will be public");
  await expect(pub(page).locator(".pub-thumb figcaption")).toHaveText("The new bow on the music stand");
  await noViolations(page);
  const file = await pub(page).locator(".pub-file pre").textContent();
  expect(file).toContain('\nimages: [{"file": "photo-1.jpg", "alt": "The new bow on the music stand"}]\n---\nNew bow.\n');
  await expect(pub(page).getByRole("link", { name: "Open GitHub's upload page" })).toHaveAttribute(
    "href",
    "https://github.com/someone/my-cycle-in/upload/main/posts/2026-12-14-cello"
  );

  // With no share sheet, saving them all is the first step; one at a time is under it.
  await expect(pub(page).getByRole("button", { name: "Save all 2" })).toBeVisible();
  await pub(page).getByText("Or save them one at a time").click();
  const [md] = await Promise.all([page.waitForEvent("download"), pub(page).getByRole("link", { name: "Save index.md" }).click()]);
  expect(md.suggestedFilename()).toBe("index.md");
  expect(readFileSync(await md.path(), "utf8")).toBe(file);
  const [photo] = await Promise.all([page.waitForEvent("download"), pub(page).getByRole("link", { name: "Save photo-1.jpg" }).click()]);
  expect(photo.suggestedFilename()).toBe("photo-1.jpg");
  const saved = readFileSync(await photo.path());
  expect(saved.subarray(0, 2)).toEqual(Buffer.from([0xff, 0xd8]));
  expect(saved.includes("Exif")).toBe(false);
  expect(saved.includes("SECRET-LOCATION")).toBe(false);
  // Resized to the site's size: 2000 wide becomes 1600.
  const width = await pub(page).locator(".pub-thumb img").evaluate((img: HTMLImageElement) => img.naturalWidth);
  expect(width).toBe(1600);

  await pub(page).getByRole("button", { name: "I've committed it" }).click();
  await expect(status(page)).toContainText("posts/2026-12-14-cello/");
});

test("publish your first post (O13): offered once there's a site, choose an item, publish it, and it's ticked", async ({ page }) => {
  const wn = page.locator("section.what-next");
  await openMore(page);
  await page.locator(".top nav").getByRole("button", { name: "What next?" }).click();
  await expect(wn.locator("li b")).not.toContainText(["Publish your first post"]);
  await wn.getByRole("button", { name: "Close" }).click();

  await setSite(page);
  await openMore(page);
  await page.locator(".top nav").getByRole("button", { name: "What next?" }).click();
  // Offered once there's a site, right after it (W18's two come last).
  await expect(wn.locator("li b")).toHaveText(["Start an effort", "Use it on another device", "Start your public site", "Publish your first post", "Share a site with someone", "Join a shared site", "Share items with someone, privately"]);
  await wn.getByRole("button", { name: "Start: Publish your first post" }).click();
  const card = page.locator(".qs-card");
  await expect(card.getByRole("heading", { level: 2 })).toHaveText("Publish your first post");
  await expect(card.getByRole("link", { name: "https://someone.github.io/my-cycle-in/" })).toBeVisible();
  await noViolations(page);
  // Close keeps it on the card.
  await page.locator(".quickstart nav").getByRole("button", { name: "Close" }).click();
  await expect(status(page)).toHaveText("Your first post: stopped. It's under What next? whenever you want it.");

  await openMore(page);
  await page.locator(".top nav").getByRole("button", { name: "What next?" }).click();
  await wn.getByRole("button", { name: "Start: Publish your first post" }).click();
  await card.getByRole("button", { name: "Cello" }).click();
  await expect(page).toHaveURL(/#item\//);
  await expect(pub(page).getByLabel("Title")).toHaveValue("Cello");
  await pub(page).getByRole("button", { name: "Preview" }).click();
  await pub(page).getByRole("button", { name: "I've committed it" }).click();
  await expect(status(page)).toContainText("Recorded.");

  await page.goto("./");
  await openMore(page);
  await page.locator(".top nav").getByRole("button", { name: "What next?" }).click();
  await expect(wn.locator("li.done b")).toContainText(["Start your public site", "Publish your first post"]);
  await expect(wn.getByRole("button", { name: "Again: Publish your first post" })).toBeVisible();
});

// Story W11: one share sheet for the post and its photos. Headless Chromium has none, so it's stood in for.
test.describe("sharing a post's files", () => {
  const previewWithPhoto = async (page: Page, answers: "ok" | "cancel" | "refuse"): Promise<void> => {
    await page.evaluate((how) => {
      const shared: string[][] = [];
      Object.assign(window, { shared });
      Object.assign(navigator, {
        canShare: () => true,
        share: (d: { files: File[] }) => {
          shared.push(d.files.map((f) => `${f.name} ${f.type} ${f.size > 0 ? "full" : "empty"}`));
          return how === "ok" ? Promise.resolve() : Promise.reject(new DOMException("no", how === "cancel" ? "AbortError" : "NotAllowedError"));
        },
      });
    }, answers);
    await setSite(page);
    await page.getByRole("link", { name: "Cello" }).click();
    await page.getByRole("button", { name: "Create a post…" }).click();
    await pub(page).getByLabel("Add photos").setInputFiles("public/backgrounds/animal-3.jpg");
    await pub(page).getByLabel("What photo 1 shows").fill("A pug in a blanket");
    await pub(page).getByRole("button", { name: "Preview" }).click();
    await expect(pub(page).getByRole("button", { name: "Share the files" })).toBeVisible();
  };
  const share = (page: Page) => pub(page).getByRole("button", { name: "Share the files", exact: true });

  test("all at once, then on to GitHub", async ({ page }) => {
    await previewWithPhoto(page, "ok");
    await expect(pub(page).getByRole("link", { name: "Save index.md" })).toBeHidden();
    await noViolations(page);
    await share(page).click();
    await expect(pub(page).getByText("Remember where you saved them")).toBeVisible();
    await expect(pub(page).getByRole("link", { name: "Open GitHub's upload page" })).toBeFocused();
    expect(await page.evaluate(() => Reflect.get(window, "shared") as unknown)).toEqual([["index.md text/markdown full", "photo-1.jpg image/jpeg full"]]);
    await noViolations(page);
  });

  test("put away, nothing changes; refused, the files can still be saved", async ({ page }) => {
    await previewWithPhoto(page, "cancel");
    await share(page).click();
    await expect.poll(() => page.evaluate(() => (Reflect.get(window, "shared") as unknown[]).length)).toBe(1);
    await expect(share(page)).toBeVisible();
    await expect(pub(page).getByRole("alert")).toHaveCount(0);

    await page.evaluate(() => {
      Object.assign(navigator, { share: () => Promise.reject(new DOMException("no", "NotAllowedError")) });
    });
    await share(page).click();
    await expect(pub(page).getByRole("alert")).toHaveText("Sharing them didn't work here. Save them instead.");
    await expect(pub(page).getByRole("button", { name: "Save all 2" })).toBeFocused();
    await expect(pub(page).getByRole("link", { name: "Save photo-1.jpg" })).toBeVisible();
    await noViolations(page);
  });
});

// Stories W12 and T8 (Ryan, 2026-12-19): a post from anything in History, and each focus page's history.
test("create a post from a History row: the gear, the form there, typing kept, and it's recorded", async ({ page }) => {
  await setSite(page);
  await page.getByRole("link", { name: "History" }).click();
  const entries = page.getByRole("region", { name: "Log entries" });
  await entries.getByRole("button", { name: "Entries options" }).click();
  await noViolations(page);
  await entries.getByRole("button", { name: "Create a post…" }).click();
  await expect(entries).toContainText("Choose Create post… on what you'd like to write about.");
  await noViolations(page);
  // UAT finding 34: the rest of the row chooses too, not the item's page.
  await expect(entries.getByRole("button", { name: /^Create post about Cello, Added on/ })).toBeVisible();
  await entries.locator("tbody td.what b").click();

  // Still on History, with the form under its row.
  await expect(page).toHaveURL(/#history$/);
  await expect(pub(page).getByLabel("Title")).toBeFocused();
  await expect(pub(page).getByLabel("Title")).toHaveValue("Cello");
  await expect(entries.getByRole("button", { name: /^Create post about/ })).toHaveCount(0);
  await pub(page).getByLabel("Notes").fill("Why I'm taking this up.");
  await entries.getByRole("button", { name: "Item changes" }).click();
  await expect(pub(page).getByLabel("Notes")).toHaveValue("Why I'm taking this up.");
  await entries.getByRole("button", { name: "Time only" }).click(); // its row isn't listed here
  await expect(pub(page).getByLabel("Notes")).toHaveValue("Why I'm taking this up.");
  await entries.getByRole("button", { name: "Everything" }).click();
  await noViolations(page);
  await pub(page).getByRole("button", { name: "Preview" }).click();
  await expect(pub(page).locator("pre")).toContainText('item: "cello"');
  await pub(page).getByRole("button", { name: "I've committed it" }).click();
  await expect(status(page)).toContainText("Recorded.");
  await page.goto("./#");
  await page.getByRole("link", { name: "Cello" }).click();
  await expect(page.locator(".posts")).toContainText("Cello");
});

// Story W13 (UAT finding 37): a phone drops the page while another app is in front, and it reloads.
test("an unfinished post survives a reload, photos and preview too, and is a line away on other pages", async ({ page }) => {
  await setSite(page);
  await page.getByRole("link", { name: "Cello" }).click();
  await page.getByRole("button", { name: "Create a post…" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Create a post…" })).toBeVisible();
  await expect(pub(page)).toHaveCount(0); // opened and left alone: nothing to keep

  await page.getByRole("button", { name: "Create a post…" }).click();
  await pub(page).getByLabel("Add photos").setInputFiles({ name: "a.jpg", mimeType: "image/jpeg", buffer: photoWithLocation() });
  await pub(page).getByLabel("What photo 1 shows").fill("The new bow");
  await pub(page).getByLabel("Notes").fill("New bow, at last.");
  await page.reload();
  await expect(pub(page).getByLabel("Notes")).toHaveValue("New bow, at last.");
  await expect(pub(page).getByLabel("What photo 1 shows")).toHaveValue("The new bow");
  expect(await pub(page).locator(".pub-photo img").evaluate((i: HTMLImageElement) => i.decode().then(() => i.naturalWidth))).toBe(1600);
  await noViolations(page);

  // Previewed, off to GitHub, and back after the page was dropped: the very same post.
  await pub(page).getByRole("button", { name: "Preview" }).click();
  const file = await pub(page).locator(".pub-file pre").textContent();
  await page.clock.fastForward("26:00:00");
  await page.reload();
  await expect(pub(page).getByRole("heading")).toHaveText("This is what will be public");
  expect(await pub(page).locator(".pub-file pre").textContent()).toBe(file);
  await pub(page).getByText("Or save them one at a time").click();
  await expect(pub(page).getByRole("link", { name: "Save photo-1.jpg" })).toBeVisible();

  // On another page it's a line, and starting a second post asks about the first.
  await page.getByRole("link", { name: "← board" }).click();
  const line = page.getByRole("region", { name: "Unfinished post" });
  await expect(line).toContainText("Your post about “Cello” isn't finished.");
  await noViolations(page);
  await page.getByRole("link", { name: "History" }).click();
  await page.getByRole("button", { name: "Entries options" }).click();
  await page.getByRole("button", { name: "Create a post…" }).click();
  await page.getByRole("button", { name: /^Create post about Cello, Added on/ }).click();
  await expect(pub(page)).toContainText("You have an unfinished post");
  await noViolations(page);
  await pub(page).getByRole("button", { name: "Cancel" }).click();
  await line.getByRole("button", { name: "Continue" }).click();
  await pub(page).getByRole("button", { name: "Edit" }).click();
  await expect(pub(page).getByLabel("Notes")).toHaveValue("New bow, at last.");
  await pub(page).getByRole("button", { name: "Cancel" }).click();
  await page.reload();
  await expect(page.getByRole("region", { name: "Log entries" })).toBeVisible();
  await expect(pub(page)).toHaveCount(0);
  await expect(line).toHaveCount(0);
});

// UAT finding 34: on Ryan's iPhone the form opened far above the tapped row, out of sight. It has to be
// on the screen without the page being scrolled for it, which scripts can't count on there.
for (const where of ["History", "a focus page"]) {
  test(`a post opens under the row it's about, on the screen, with no scrolling: ${where}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 660 });
    await page.evaluate(() => {
      Element.prototype.scrollIntoView = () => undefined;
      window.scrollTo = () => undefined;
      window.scrollBy = () => undefined;
    });
    await page.locator(".group h3").getByRole("link", { name: "Music" }).click();
    for (let i = 1; i <= 12; i++) {
      await page.getByRole("button", { name: "Log time…" }).click();
      await page.locator('form[data-form="panel-log"]').getByLabel("minutes").fill(String(i));
      await page.locator('form[data-form="panel-log"]').getByRole("button", { name: "Save log" }).click();
      await expect(page.locator("tbody tr")).toHaveCount(i + 1);
    }
    if (where === "History") await page.getByRole("link", { name: "History" }).click();
    await page.getByRole("button", { name: "Entries options" }).click();
    await page.getByRole("button", { name: "Create a post…" }).click();
    const last = page.getByRole("button", { name: /^Create post about Cello, Added on/ });
    await last.evaluate((el) => {
      document.documentElement.scrollTop += el.getBoundingClientRect().top - 300;
    });
    const before = (await last.boundingBox())?.y ?? 0;
    await last.click();
    const top = (await pub(page).boundingBox())?.y ?? -1;
    expect(Math.abs(top - before)).toBeLessThan(120);
    await expect(pub(page).getByRole("heading")).toBeInViewport();
  });
}

test("a focus page has its own history, and time logged on the category can be a post", async ({ page }) => {
  await setSite(page);
  await page.locator(".group h3").getByRole("link", { name: "Music" }).click();
  await page.getByRole("button", { name: "Log time…" }).click();
  const form = page.locator('form[data-form="panel-log"]');
  await form.getByLabel("minutes").fill("25");
  await form.getByLabel("note").fill("Listened to the Bach suites");
  await form.getByRole("button", { name: "Save log" }).click();

  const history = page.getByRole("region", { name: "Music history" });
  await expect(history.locator("tbody tr")).toHaveCount(2); // the time, and Cello being added
  await noViolations(page);
  await history.getByRole("button", { name: "Entries options" }).click();
  await history.getByRole("button", { name: "Create a post…" }).click();
  await history.getByRole("button", { name: /^Create post about Music, Check-in on/ }).click();
  await expect(pub(page).getByLabel("Title")).toHaveValue("Music: Listened to the Bach suites");
  await expect(pub(page).getByLabel("Notes")).toHaveValue("Listened to the Bach suites");
  await pub(page).getByRole("button", { name: "Preview" }).click();
  await expect(pub(page).locator("pre")).toContainText('item_name: "Music"');
  await pub(page).getByRole("button", { name: "I've committed it" }).click();
  await expect(page.locator(".posts")).toContainText("Music: Listened to the Bach suites");
  await page.reload();
  await expect(page.locator(".posts")).toContainText("Music: Listened to the Bach suites");
});
