// Story S2 part 2 (ADR-0058, ADR-0059): two people, two browsers, one private repo. GitHub is stood in
// for by one set of files both browsers reach; nothing leaves the machine.
import { createHash } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Browser, Page, Route, TestInfo } from "@playwright/test";
import { partOf } from "./partof";
import { openMore } from "./more";
import { nameAndPlace } from "./arrange";

/** A change is sent three seconds after it's made, which leaves the usual five little to spare. */
const soon = expect.configure({ timeout: 15_000 });
// Two people and several of those waits: the longest takes most of the usual half minute on a quiet machine.
test.describe.configure({ timeout: 90_000 });
const REPO = "/repos/our-farm/shared";
const KEY = `github_pat_${"A1b2".repeat(20)}`;

class Hub {
  files = new Map<string, string>();
  isPrivate = true;
  down = false;
  /** The key waits for the organization's owner to approve it. */
  waiting = false;
  puts = 0;
  sha(text: string): string {
    const b = Buffer.from(text);
    return createHash("sha1").update(`blob ${String(b.length)}\0`).update(b).digest("hex");
  }
  async answer(route: Route): Promise<void> {
    const r = route.request();
    const path = new URL(r.url()).pathname;
    const json = (status: number, b: unknown) => route.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(b) });
    if (this.down) return route.abort();
    if (this.waiting || r.headers()["authorization"] !== `Bearer ${KEY}`) return json(404, {});
    if (path === REPO) return json(200, { full_name: "our-farm/shared", private: this.isPrivate });
    if (r.method() === "GET" && path === `${REPO}/contents/shared`)
      return this.files.size === 0 ? json(404, {}) : json(200, [...this.files].map(([name, t]) => ({ name, sha: this.sha(t) })));
    if (path.startsWith(`${REPO}/git/blobs/`)) {
      const text = [...this.files.values()].find((t) => path.endsWith(this.sha(t)));
      return text === undefined ? json(404, {}) : json(200, { content: Buffer.from(text).toString("base64").replace(/(.{60})/g, "$1\n") });
    }
    if (r.method() === "PUT" && path.startsWith(`${REPO}/contents/shared/`)) {
      const name = path.slice(`${REPO}/contents/shared/`.length);
      const body = r.postDataJSON() as { content: string; sha?: string };
      const was = this.files.get(name);
      if ((was === undefined ? undefined : this.sha(was)) !== body.sha) return json(409, {});
      this.puts++;
      this.files.set(name, Buffer.from(body.content, "base64").toString());
      return json(200, {});
    }
    return json(404, {});
  }
}

async function open(browser: Browser, info: TestInfo, hub: Hub): Promise<Page> {
  const { colorScheme, viewport, baseURL } = info.project.use;
  const context = await browser.newContext({ ...(colorScheme !== undefined ? { colorScheme } : {}), ...(viewport !== undefined ? { viewport } : {}), ...(baseURL !== undefined ? { baseURL } : {}) });
  const page = await context.newPage();
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
    localStorage.setItem("cycle-in.backup", JSON.stringify({ how: "folder", plan: "weekly", last: { at: new Date().toISOString(), count: 999 } }));
  });
  await page.route("https://api.github.com/**", (r) => hub.answer(r));
  return page;
}
async function person(browser: Browser, info: TestInfo, hub: Hub, name: string): Promise<Page> {
  const page = await open(browser, info, hub);
  await page.goto("./#sharing");
  await page.getByLabel("Private repo's address").fill("https://github.com/our-farm/shared");
  await page.getByLabel("Your name, as they'll see it").fill(name);
  await page.getByRole("button", { name: "Next" }).click();
  return page;
}
async function addKey(page: Page): Promise<void> {
  await page.getByLabel("The key").fill(KEY);
  await page.getByRole("button", { name: "Save the key" }).click();
}
async function addItem(page: Page, name: string): Promise<void> {
  await page.goto("./#");
  await page.getByRole("button", { name: "Add item…" }).click();
  await page.locator('form[data-form="add"] input[name="name"]').fill(name);
  await partOf(page.locator('form[data-form="add"]'), "House");
  await page.locator('form[data-form="add"] button[type="submit"]').click();
  await expect(page.getByRole("link", { name, exact: true })).toBeVisible();
  await page.goto("./#sharing");
}
async function shareIt(page: Page, name: string): Promise<void> {
  await page.getByLabel("Share an item").selectOption({ label: name });
  await page.getByRole("button", { name: "Share it" }).click();
  await expect(page.getByRole("button", { name: `Stop sharing ${name}` })).toBeVisible();
}
const syncNow = async (page: Page): Promise<void> => {
  await page.getByRole("button", { name: "Sync now" }).click();
  await expect(page.getByRole("button", { name: "Sync now" })).toBeEnabled();
};
async function noViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

test("one shares, the other accepts and does it, and it's done for both; nothing else goes", async ({ browser }, info) => {
  const hub = new Hub();
  const ryan = await person(browser, info, hub, "Ryan");
  await noViolations(ryan);
  await addKey(ryan);
  await expect(ryan.getByText("Last synced")).toBeVisible();
  expect(hub.puts).toBe(0); // nothing shared, nothing sent
  await addItem(ryan, "Private thing");
  await addItem(ryan, "Dishes");
  await shareIt(ryan, "Dishes");
  // It goes by itself, a moment after.
  await soon.poll(() => hub.puts).toBe(1);

  const sam = await person(browser, info, hub, "Sam");
  await addKey(sam);
  const offer = sam.getByRole("form", { name: "Dishes" });
  await expect(offer).toContainText("Ryan shared Dishes");
  await noViolations(sam);
  await offer.getByLabel("Your category for it").fill("Chores");
  await offer.getByRole("button", { name: "Add it" }).click();
  await expect(offer).toHaveCount(0);
  await sam.goto("./#");
  await sam.getByRole("button", { name: /^Done/ }).first().click();
  await soon.poll(() => [...hub.files.values()].join("")).toContain('"kind":"done"');

  await syncNow(ryan);
  await expect(ryan.getByRole("region", { name: "What you share" })).toContainText("by Sam");
  await expect(ryan.getByRole("region", { name: "What others did" })).toContainText("Sam did Dishes");
  await expect(ryan.getByRole("region", { name: "What others did" })).toContainText(/today at \d/);
  await noViolations(ryan);
  // On the item's own page, and in its category's Done today.
  await ryan.goto("./#focus/House");
  await expect(ryan.locator(".donetoday")).toContainText("by Sam");
  await ryan.locator(".donetoday").getByRole("link", { name: /Dishes/ }).click();
  await expect(ryan.locator(".detail")).toContainText(/Last done today at .* by Sam/);
  await expect(ryan.getByRole("region", { name: "done by others" })).toContainText("Sam did this");
  await noViolations(ryan);
  await ryan.goto("./#sharing");
  // Kept: it's still so after opening again, and hearing it again adds nothing.
  await ryan.reload();
  await expect(ryan.getByText("Last synced")).toBeVisible();
  await expect(ryan.getByRole("region", { name: "What others did" }).getByRole("listitem").filter({ hasText: "did" })).toHaveCount(1);
  const all = [...hub.files.values()].join("");
  for (const secret of ["Private thing", "House", "Chores"]) expect(all).not.toContain(secret);
  expect(hub.files.size).toBe(2);
});

test("someone who started from a copy of your backup already has the item: they're asked, and it's done for both", async ({ browser }, info) => {
  const hub = new Hub();
  const people = [await person(browser, info, hub, "Ryan"), await person(browser, info, hub, "Sam")] as const;
  const events = [{ id: "i", at: "2026-12-01T10:00:00.000Z", v: 1, kind: "item-added", item: { id: "puppy", name: "Walk the puppy", category: "Home", cadence: { kind: "daily" } } }];
  for (const p of people) {
    await p.goto("./#");
    await p.locator("#import-file").setInputFiles({ name: "a.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ format: "cycle-in-events", bundleVersion: 1, exportedAt: "2026-12-01T10:00:00.000Z", events })) });
    await expect(p.getByRole("link", { name: "Walk the puppy", exact: true })).toBeVisible();
    await p.goto("./#sharing");
  }
  const [ryan, sam] = people;
  await addKey(ryan);
  await shareIt(ryan, "Walk the puppy");
  await soon.poll(() => hub.puts).toBe(1);
  await addKey(sam);
  const offer = sam.getByRole("form", { name: "Walk the puppy" });
  await expect(offer).toContainText("You already have it");
  await offer.getByRole("button", { name: "Share it too" }).click();
  await expect(sam.getByRole("button", { name: "Stop sharing Walk the puppy" })).toBeVisible();
  await sam.goto("./#");
  await sam.getByRole("button", { name: /^Done/ }).first().click();
  await soon.poll(() => [...hub.files.values()].join("")).toContain('"kind":"done"');
  // Coming back to the board, it says who did it, since the item has just left the list.
  await ryan.goto("./#");
  await ryan.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(ryan.locator("#app p.status")).toContainText(/Sam did Walk the puppy, today at \d/);
  await ryan.goto("./#sharing");
  await expect(ryan.getByRole("region", { name: "What you share" })).toContainText(/Last done today at .* by Sam/);
});

test("the quick start: set up, invite by a link, share from the item's page, and the other joins from the link", async ({ browser }, info) => {
  const hub = new Hub();
  const ryan = await open(browser, info, hub);
  await ryan.goto("./");
  await openMore(ryan);
  await ryan.locator(".top nav").getByRole("button", { name: "What next?" }).click();
  await ryan.getByRole("button", { name: "Start: Share items with someone, privately" }).click();
  await expect(ryan.getByRole("link", { name: "Make a private repo" })).toHaveAttribute("href", /visibility=private/);
  await ryan.getByLabel("Private repo's address").fill("https://github.com/our-farm/shared");
  await ryan.getByLabel("Your name, as they'll see it").fill("Ryan");
  await ryan.getByRole("button", { name: "Next" }).click();
  await addKey(ryan);
  await expect(ryan.getByRole("link", { name: "Open Member privileges" })).toHaveAttribute("href", "https://github.com/organizations/our-farm/settings/member_privileges");
  await expect(ryan.getByText("Step 3 of 3")).toBeVisible();
  await ryan.getByText("Read it first").click();
  const message = await ryan.locator(".qs-message").innerText();
  await noViolations(ryan);
  await ryan.setViewportSize({ width: 360, height: 740 });
  expect(await ryan.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await addItem(ryan, "Dishes");
  await ryan.goto("./#");
  await ryan.getByRole("link", { name: "Dishes", exact: true }).click();
  await ryan.getByRole("button", { name: "Share", exact: true }).click();
  await expect(ryan.locator("#app p.status")).toContainText("Dishes is shared");
  await ryan.getByRole("button", { name: "Add check-in…" }).click();
  await expect(ryan.locator('form[data-form="checkin"]')).toContainText("go to the others too");
  await ryan.getByRole("button", { name: "Cancel" }).click();
  await soon.poll(() => hub.puts).toBe(1);

  // Their side: a new cycle-in, still on its welcome, opened by the link; then away to GitHub and back.
  const link = /https?:\/\/\S+\?share=\S+/.exec(message)?.[0] ?? "";
  const sam = await open(browser, info, hub);
  await sam.addInitScript(() => { localStorage.removeItem("cycle-in.quickstart-seen"); });
  await sam.goto(link);
  await expect(sam.getByText("Step 1 of 2")).toBeVisible();
  await expect(sam.getByText("would like to share items with you")).toBeVisible();
  expect(new URL(sam.url()).search).toBe("");
  await noViolations(sam);
  await sam.goto("./#");
  await sam.goto(link);
  await expect(sam.getByLabel("Private repo's address")).toHaveValue("https://github.com/our-farm/shared");
  await sam.getByLabel("Your name, as they'll see it").fill("Sam");
  await sam.getByRole("button", { name: "Next" }).click();
  await addKey(sam);
  await sam.getByRole("form", { name: "Dishes" }).getByLabel("Your category for it").fill("Chores");
  await sam.getByRole("button", { name: "Add it" }).click();
  await expect(sam.getByRole("button", { name: "Stop sharing Dishes" })).toBeVisible();
  await sam.goto("./#");
  await sam.getByRole("button", { name: /^Done/ }).first().click();
  await soon.poll(() => [...hub.files.values()].join("")).toContain('"kind":"done"');

  // It's in History under their name, apart from your own time.
  await ryan.goto("./#history");
  await ryan.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(ryan.getByRole("region", { name: "done by others" })).toContainText("Sam did Dishes");
  await noViolations(ryan);
  // From the list too, in the item's ⋯ menu, and a shared one says so.
  await addItem(ryan, "Bins");
  await ryan.goto("./#");
  const bins = ryan.locator("li.item").filter({ hasText: "Bins" }).first();
  await bins.getByRole("button", { name: "More actions for Bins" }).click();
  await bins.getByRole("button", { name: "Share", exact: true }).click();
  await expect(bins).toContainText("shared");
  await expect(bins.getByRole("button", { name: "Stop sharing" })).toBeVisible();
  // Stopping from the item's page.
  await ryan.goto("./#");
  await ryan.goto("./#focus/House");
  await ryan.locator(".donetoday").getByRole("link", { name: /Dishes/ }).click();
  await ryan.getByRole("button", { name: "Stop sharing" }).click();
  await expect(ryan.getByRole("button", { name: "Share", exact: true })).toBeVisible();
});

test("a whole category (S3): shared after saying what goes, warned about when adding, one yes, and later items join", async ({ browser }, info) => {
  const hub = new Hub();
  const ryan = await person(browser, info, hub, "Ryan");
  await addKey(ryan);
  await addItem(ryan, "Dishes");
  await addItem(ryan, "Bins");
  await ryan.goto("./#focus/House");
  await ryan.getByRole("button", { name: "Share this category…" }).click();
  const ask = ryan.getByRole("group", { name: "Share House" });
  await expect(ask).toContainText("Now: Dishes, Bins.");
  expect(hub.puts).toBe(0);
  await noViolations(ryan);
  await ask.getByRole("button", { name: "Share it" }).click();
  await expect(ryan.getByRole("button", { name: "Stop sharing this category" })).toBeVisible();
  await soon.poll(() => [...hub.files.values()].join("")).toContain("Bins");

  const sam = await person(browser, info, hub, "Sam");
  await addKey(sam);
  const card = sam.getByRole("form", { name: "House" });
  await expect(card).toContainText("Ryan shared all of House, 2 items");
  await noViolations(sam);
  await expect(card.getByLabel("Your category for them")).toHaveValue("House");
  await card.getByLabel("Your category for them").fill("Chores");
  await card.getByRole("button", { name: "Add them all" }).click();
  await expect(sam.getByRole("button", { name: "Stop sharing Dishes" })).toBeVisible();
  await expect(sam.getByRole("button", { name: "Stop sharing Bins" })).toBeVisible();

  // Adding: the warning comes as the category is typed, and goes when it's another.
  await ryan.goto("./#");
  await ryan.getByRole("button", { name: "Add item…" }).click();
  const form = ryan.locator('form[data-form="add"]');
  await form.locator('input[name="name"]').fill("Sweep");
  await partOf(form, "house");
  await expect(form).toContainText("House is shared, so this will be too.");
  await partOf(form, "Music");
  await expect(form).not.toContainText("is shared");
  await partOf(form, "house");
  await noViolations(ryan);
  await form.locator('button[type="submit"]').click();
  await expect(ryan.locator(".shared-too")).toContainText("Sweep");
  await soon.poll(() => [...hub.files.values()].join("")).toContain("Sweep");
  await syncNow(sam);
  await expect(sam.getByRole("button", { name: "Stop sharing Sweep" })).toBeVisible();
  await sam.goto("./#focus/Chores");
  await expect(sam.locator("li.item").filter({ hasText: "Sweep" })).toBeVisible();

  await ryan.goto("./#");
  await ryan.goto("./#focus/House");
  await ryan.getByRole("button", { name: "Stop sharing this category" }).click();
  await expect(ryan.getByRole("button", { name: "Share this category…" })).toBeVisible();
  await expect(ryan.locator("li.item").first()).not.toContainText("shared");
});

test("putting something in a shared category says so first, from the QuickStart, a change of category and a rename", async ({ browser }, info) => {
  const hub = new Hub();
  const page = await person(browser, info, hub, "Ryan");
  await addKey(page);
  await addItem(page, "Dishes");
  await page.goto("./#focus/House");
  await page.getByRole("button", { name: "Share this category…" }).click();
  await page.getByRole("button", { name: "Share it", exact: true }).click();
  await expect(page.getByRole("button", { name: "Stop sharing this category" })).toBeVisible();
  const said = page.locator(".shared-hint");

  await page.goto("./#");
  await page.getByRole("button", { name: "Add item…" }).click();
  await page.locator('form[data-form="add"] input[name="name"]').fill("Rake");
  await partOf(page.locator('form[data-form="add"]'), "Yard");
  await page.locator('form[data-form="add"] button[type="submit"]').click();
  await page.goto("./#focus/Yard");
  const arrange = await nameAndPlace(page);
  await expect(said).toHaveCount(0);
  await arrange.locator('input[name="name"]').fill("House");
  await expect(said).toContainText("House is shared");
  await page.goto("./#");
  await page.getByRole("link", { name: "Rake", exact: true }).click();
  await page.getByRole("button", { name: "Change category…" }).click();
  await page.locator('form[data-form="category"] input[name="category"]').fill("house");
  await expect(said).toContainText("House is shared");
  await page.locator('form[data-form="category"] button[type="submit"]').click();
  await expect(page.locator(".shared-too")).toContainText("Rake");
  await expect(page.getByRole("button", { name: "Stop sharing" })).toBeVisible();

  // The QuickStart says so as it's chosen.
  await page.goto("./#");
  await openMore(page);
  await page.getByRole("button", { name: "QuickStart" }).click();
  const card = page.locator(".qs-card");
  await card.getByRole("button", { name: "Skip", exact: true }).click();
  await card.getByRole("button", { name: "Walk me through it" }).click();
  await card.locator('[name="name"]').fill("Sweep");
  await card.getByRole("button", { name: "Next: how often" }).click();
  await card.getByRole("button", { name: "Next: what it's part of" }).click();
  await expect(said).toHaveCount(0);
  await card.getByRole("radio", { name: "House" }).check();
  await expect(said).toContainText("House is shared, so this will be too.");
});

test("a repo that isn't private is refused when it's added, and gets nothing if it's made public later", async ({ browser }, info) => {
  const hub = new Hub();
  hub.isPrivate = false;
  const page = await person(browser, info, hub, "Ryan");
  await addKey(page);
  await expect(page.getByRole("alert")).toContainText("is public, so nothing was sent");
  hub.isPrivate = true;
  await addKey(page);
  await expect(page.getByText("Last synced")).toBeVisible();
  await addItem(page, "Dishes");
  hub.isPrivate = false;
  await shareIt(page, "Dishes");
  await syncNow(page);
  await expect(page.getByRole("alert")).toContainText("is public, so nothing was sent");
  expect(hub.puts).toBe(0);
});

test("a key waiting for the owner's approval is kept, and works once it's approved", async ({ browser }, info) => {
  const hub = new Hub();
  hub.waiting = true;
  const sam = await person(browser, info, hub, "Sam");
  await addKey(sam);
  await expect(sam.getByRole("region", { name: "Your key needs a yes first" })).toContainText("asks the owner of our-farm to approve it");
  await expect(sam.getByLabel("The key")).toHaveCount(0);
  await noViolations(sam);
  hub.waiting = false;
  await sam.getByRole("button", { name: "Check again" }).click();
  await expect(sam.getByText("Last synced")).toBeVisible();
  await expect(sam.getByRole("alert")).toHaveCount(0);
});

test("with no connection it waits, and goes at the next sync", async ({ browser }, info) => {
  const hub = new Hub();
  const page = await person(browser, info, hub, "Ryan");
  await addKey(page);
  await expect(page.getByText("Last synced")).toBeVisible();
  await addItem(page, "Dishes");
  hub.down = true;
  await shareIt(page, "Dishes");
  await syncNow(page);
  await expect(page.getByRole("alert")).toContainText("goes next time");
  hub.down = false;
  await syncNow(page);
  await expect(page.getByRole("alert")).toHaveCount(0);
  expect(hub.puts).toBe(1);
});

test("a sync while you're typing leaves what you typed", async ({ browser }, info) => {
  const hub = new Hub();
  const ryan = await person(browser, info, hub, "Ryan");
  await addKey(ryan);
  await addItem(ryan, "Dishes");
  await shareIt(ryan, "Dishes");
  await soon.poll(() => hub.puts).toBe(1);
  await ryan.goto("./#");
  await ryan.getByRole("button", { name: "Add item…" }).click();
  const name = ryan.locator('form[data-form="add"] input[name="name"]');
  await name.fill("Half a na");
  await name.blur();
  // Someone else's file arrives while the form is open.
  hub.files.set("sam.json", JSON.stringify({ format: "cycle-in-shared", version: 1, events: [{ id: "s1", at: "2026-12-01T10:00:00.000Z", itemId: "z", by: { id: "p", name: "Sam" }, fact: { kind: "offer", name: "Bins", cadence: { kind: "weekly" } } }] }));
  const read = ryan.waitForResponse((r) => r.url().includes("/git/blobs/"));
  await ryan.evaluate(() => window.dispatchEvent(new Event("online")));
  await read;
  await ryan.waitForTimeout(300);
  await expect(name).toHaveValue("Half a na");
  await ryan.goto("./#sharing");
  await expect(ryan.getByRole("form", { name: "Bins" })).toBeVisible();
});

test("stopping, then setting it up again, keeps you the same person", async ({ browser }, info) => {
  const hub = new Hub();
  const page = await person(browser, info, hub, "Ryan");
  await addKey(page);
  await addItem(page, "Dishes");
  await shareIt(page, "Dishes");
  await soon.poll(() => hub.puts).toBe(1);
  const who = () => new Set([...[...hub.files.values()].join("").matchAll(/"by":\{"id":"([^"]+)"/g)].map((m) => m[1]));
  const before = who();
  await page.getByText("About this sharing").click();
  await page.getByRole("button", { name: "Stop using this repo" }).click();
  await page.getByLabel("Private repo's address").fill("https://github.com/our-farm/shared");
  await page.getByLabel("Your name, as they'll see it").fill("Ryan K");
  await page.getByRole("button", { name: "Next" }).click();
  await addKey(page);
  await soon.poll(() => [...hub.files.values()].join("")).toContain("Ryan K");
  expect(who()).toEqual(before);
});

test("handing over a list (S1): theirs with nothing set up, sent again adds only what's new, then shared through a repo in one tap", async ({ browser }, info) => {
  const hub = new Hub();
  const ryan = await person(browser, info, hub, "Ryan");
  await addItem(ryan, "Hens");
  await addItem(ryan, "Water the beds");
  const handOver = async (): Promise<string> => {
    await ryan.goto("./#");
    await ryan.goto("./#focus/House");
    await ryan.getByRole("button", { name: "Hand over this list…" }).click();
    const block = ryan.getByRole("group", { name: "Hand over House" });
    await expect(block).toContainText("Anyone with the link can read the list");
    return /https?:\/\/\S+#list=\S+/.exec(await block.locator(".qs-message").innerText())?.[0] ?? "";
  };
  const link = await handOver();
  await noViolations(ryan);
  await ryan.setViewportSize({ width: 360, height: 740 });
  expect(await ryan.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  // A cycle-in never opened before: the list is the first thing it shows.
  const sam = await open(browser, info, hub);
  await sam.addInitScript(() => { if (sessionStorage.getItem("x") === null) { sessionStorage.setItem("x", "1"); localStorage.removeItem("cycle-in.quickstart-seen"); } });
  await sam.goto(link);
  const handed = sam.getByRole("region", { name: "A list for you: House" });
  await expect(handed.getByRole("listitem")).toHaveCount(2);
  await noViolations(sam);
  await handed.getByLabel("Put them in").fill("Ryan's place");
  await handed.getByRole("button", { name: "Add all 2" }).click();
  // The chores, not the quick starts or a backup to choose, are what they see.
  await expect(sam.locator("li.item").first()).toBeInViewport();
  await expect(sam.getByRole("link", { name: "Hens", exact: true })).toBeVisible();
  expect(sam.url()).not.toContain("list=");
  await sam.reload();
  await expect(sam.getByRole("link", { name: "Hens", exact: true })).toBeVisible();
  await sam.goto(link);
  await expect(sam.getByText("You already have everything on this list.")).toBeVisible();

  await addItem(ryan, "Post");
  await sam.goto("./#");
  await sam.goto(await handOver());
  await expect(sam.getByRole("region", { name: "A list for you: House" }).getByRole("listitem")).toHaveText([/Post/]);
  await sam.getByLabel("Put them in").fill("Ryan's place");
  await sam.getByRole("button", { name: "Add it" }).click();
  await expect(sam.getByRole("link", { name: "Post", exact: true })).toBeVisible();
  expect(hub.puts).toBe(0);

  // Later, properly: a private repo, the category shared, and one yes for what's already there.
  await ryan.goto("./#sharing");
  await addKey(ryan);
  await ryan.goto("./#focus/House");
  await ryan.getByRole("button", { name: "Share this category…" }).click();
  await ryan.getByRole("button", { name: "Share it", exact: true }).click();
  await soon.poll(() => hub.puts).toBe(1);
  await sam.goto("./#sharing");
  await sam.getByLabel("Private repo's address").fill("https://github.com/our-farm/shared");
  await sam.getByLabel("Your name, as they'll see it").fill("Sam");
  await sam.getByRole("button", { name: "Next" }).click();
  await addKey(sam);
  const card = sam.getByRole("form", { name: "House, already yours" });
  await expect(card).toContainText("You already have 3 of its items");
  await noViolations(sam);
  await card.getByRole("button", { name: "Share them too" }).click();
  for (const n of ["Hens", "Water the beds", "Post"]) await expect(sam.getByRole("button", { name: `Stop sharing ${n}` })).toBeVisible();
  await addItem(ryan, "Bins");
  await soon.poll(() => [...hub.files.values()].join("")).toContain("Bins");
  await syncNow(sam);
  await expect(sam.getByRole("button", { name: "Stop sharing Bins" })).toBeVisible();
});

test("every item of a long list arrives with its how-to (S4)", async ({ browser }, info) => {
  const items = Array.from({ length: 20 }, (_, i) => [`id-${String(i)}`, `Chore ${String(i)}`, { kind: "daily" }, `How ${String(i)}`]);
  const page = await open(browser, info, new Hub());
  await page.goto(`./#list=${Buffer.from(JSON.stringify([1, "House", items])).toString("base64url")}`);
  await page.getByRole("button", { name: "Add all 20" }).click();
  await expect(page.locator("#app p.status")).toContainText("Added 20 things");
  await openMore(page);
  await page.getByRole("button", { name: "Back up" , exact: true }).waitFor();
  for (let i = 0; i < 20; i++) {
    await page.goto(`./#item/id-${String(i)}`);
    await expect(page.locator(".detail .howto")).toHaveText(`How ${String(i)}`);
  }
});

test("a list's link cut short says so, and adds nothing", async ({ browser }, info) => {
  const page = await open(browser, info, new Hub());
  await page.goto("./#list=WzEsIkhvdXNlIixbWyJ");
  await expect(page.getByRole("heading", { name: "This list didn't arrive whole" })).toBeVisible();
  await noViolations(page);
});

test("a how-to (S4): written on the item, seen before it goes, and there for whoever it's given to", async ({ browser }, info) => {
  const hub = new Hub();
  const ryan = await person(browser, info, hub, "Ryan");
  await addKey(ryan);
  await addItem(ryan, "Feed the dog");
  await ryan.goto("./#");
  await ryan.getByRole("link", { name: "Feed the dog", exact: true }).click();
  await ryan.getByRole("button", { name: "Write how-to…" }).click();
  const form = ryan.locator('form[data-form="howto"]');
  await expect(form).toContainText("It goes along if you share this or hand it over");
  await form.getByLabel("how to do it").fill("Two scoops.\nThe bag is in the pantry.");
  await noViolations(ryan);
  await form.getByRole("button", { name: "Save" }).click();
  await expect(ryan.locator(".detail .howto")).toHaveText("Two scoops.\nThe bag is in the pantry.");
  // On the list, in the ⋯ menu.
  await ryan.goto("./#");
  const row = ryan.locator("li.item").filter({ hasText: "Feed the dog" }).first();
  await expect(row).toContainText("how-to in ⋯");
  await row.getByRole("button", { name: "More actions for Feed the dog" }).click();
  await expect(row.locator(".howto")).toContainText("Two scoops");
  await noViolations(ryan);

  // Handed over: shown before it's sent, and to whoever opens it.
  await ryan.goto("./#focus/House");
  await ryan.getByRole("button", { name: "Hand over this list…" }).click();
  const hand = ryan.getByRole("group", { name: "Hand over House" });
  await expect(hand.locator(".howto")).toContainText("in the pantry");
  const link = /https?:\/\/\S+#list=\S+/.exec(await hand.locator(".qs-message").innerText())?.[0] ?? "";
  const pat = await open(browser, info, hub);
  await pat.goto(link);
  await expect(pat.locator(".howto")).toContainText("Two scoops");
  await pat.getByRole("button", { name: "Add it" }).click();
  await pat.getByRole("link", { name: "Feed the dog", exact: true }).click();
  await expect(pat.locator(".detail .howto")).toContainText("Two scoops");

  // Shared from the Sharing page: seen first, then the other person has it and can change it for both.
  await ryan.goto("./#sharing");
  await ryan.getByLabel("Share an item").selectOption({ label: "Feed the dog" });
  await ryan.getByRole("button", { name: "Share it" }).click();
  const ask = ryan.getByRole("group", { name: "Share Feed the dog" });
  await expect(ask.locator(".howto")).toContainText("in the pantry");
  await noViolations(ryan);
  expect(hub.puts).toBe(0);
  await ask.getByRole("button", { name: "Share it" }).click();
  await soon.poll(() => hub.puts).toBe(1);
  const sam = await person(browser, info, hub, "Sam");
  await addKey(sam);
  const offer = sam.getByRole("form", { name: "Feed the dog" });
  await expect(offer.locator(".howto")).toContainText("Two scoops");
  await offer.getByLabel("Your category for it").fill("Chores");
  await offer.getByRole("button", { name: "Add it" }).click();
  await sam.goto("./#");
  await sam.getByRole("link", { name: "Feed the dog", exact: true }).click();
  await sam.getByRole("button", { name: "Change how-to…" }).click();
  await expect(sam.locator('form[data-form="howto"]')).toContainText("the others see this too");
  await sam.getByLabel("how to do it").fill("Three scoops now.");
  await sam.locator('form[data-form="howto"]').getByRole("button", { name: "Save" }).click();
  await soon.poll(() => [...hub.files.values()].join("")).toContain("Three scoops now.");
  await syncNow(ryan);
  await ryan.goto("./#focus/House");
  await ryan.getByRole("link", { name: "Feed the dog", exact: true }).first().click();
  await expect(ryan.locator(".detail .howto")).toHaveText("Three scoops now.");
});

test("the Sharing page over a photo: every word is backed, and what's folded open stays open through a sync", async ({ browser }, info) => {
  const hub = new Hub();
  const page = await person(browser, info, hub, "Ryan");
  await addKey(page);
  await expect(page.getByText("Step 3 of 3")).toBeVisible();
  await page.getByText("About this sharing").click();
  await expect(page.getByText("Nothing else in cycle-in is sent.")).toBeVisible();
  await page.getByText("Read it first").click();
  await syncNow(page);
  await expect(page.getByText("Nothing else in cycle-in is sent.")).toBeVisible();
  await expect(page.locator(".qs-message")).toBeVisible();
  await noViolations(page);
  // Over a photo, as the board is: nothing sits straight on it.
  await page.evaluate(() => { document.documentElement.dataset["bg"] = "frost"; });
  await noViolations(page);
  const bare = await page.locator(".stack").evaluate((stack) =>
    [...stack.children].filter((c) => getComputedStyle(c).backgroundColor === "rgba(0, 0, 0, 0)").map((c) => c.className)
  );
  expect(bare).toEqual([]);
});
