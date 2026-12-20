// Story W11 (ADR-0046): a key on this device, and Publish in one commit. GitHub is stood in for: every
// call to api.github.com is answered here, and nothing leaves the machine.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

const pub = (page: Page) => page.locator("section.publish");
const status = (page: Page) => page.locator("#app p.status");
const KEY = `github_pat_${"A1b2".repeat(20)}`;
const REPO = "/repos/someone/my-cycle-in";

async function noViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

interface Call {
  method: string;
  path: string;
  auth: string | null;
  body: Record<string, unknown> | undefined;
}

/** GitHub, as far as cycle-in uses it. `refuse`: a status every call gets instead. */
async function github(page: Page, refuse?: number): Promise<Call[]> {
  const calls: Call[] = [];
  let blobs = 0;
  await page.route("https://api.github.com/**", async (route: Route) => {
    const r = route.request();
    const path = new URL(r.url()).pathname;
    const body = r.postData() !== null ? (JSON.parse(r.postData() ?? "{}") as Record<string, unknown>) : undefined;
    calls.push({ method: r.method(), path, auth: await r.headerValue("authorization"), body });
    const json = (status: number, b: unknown) => route.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(b) });
    if (refuse !== undefined) return json(refuse, { message: "no" });
    if (r.method() === "GET" && path === REPO) return json(200, { full_name: "someone/my-cycle-in" });
    if (path === `${REPO}/git/blobs`) return json(201, { sha: `blob${String(++blobs)}` });
    if (path === `${REPO}/git/ref/heads/main`) return json(200, { object: { sha: "head1" } });
    if (path === `${REPO}/git/commits/head1`) return json(200, { tree: { sha: "tree0" } });
    if (path === `${REPO}/git/trees`) return json(201, { sha: "tree1" });
    if (path === `${REPO}/git/commits`) return json(201, { sha: "commit1" });
    if (path === `${REPO}/git/refs/heads/main`) return json(200, { object: { sha: "commit1" } });
    return json(404, { message: "Not Found" });
  });
  return calls;
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
    localStorage.setItem("cycle-in.backup", JSON.stringify({ how: "folder", plan: "weekly", last: { at: new Date().toISOString(), count: 999 } }));
  });
  await page.clock.install({ time: new Date("2026-12-14T09:05:00") });
  await page.goto("./");
  const events = [
    { id: "s", at: "2026-12-01T10:00:00.000Z", v: 1, kind: "site-set", repo: "https://github.com/someone/my-cycle-in" },
    { id: "i", at: "2026-12-01T10:00:00.000Z", v: 1, kind: "item-added", item: { id: "cello", name: "Cello", category: "Music", cadence: { kind: "daily" } } },
  ];
  await page.locator("#import-file").setInputFiles({
    name: "a.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ format: "cycle-in-events", bundleVersion: 1, exportedAt: "2026-12-01T10:00:00.000Z", events })),
  });
  await page.getByRole("link", { name: "Cello", exact: true }).click();
});

async function preview(page: Page, photo = true): Promise<void> {
  await page.getByRole("button", { name: "Create a post…" }).click();
  await pub(page).getByLabel("Notes").fill("New bow.");
  if (photo) {
    await pub(page).getByLabel("Add photos").setInputFiles("public/backgrounds/animal-3.jpg");
    await pub(page).getByLabel("What photo 1 shows").fill("A pug in a blanket");
  }
  await pub(page).getByRole("button", { name: "Preview" }).click();
  await expect(pub(page).getByRole("heading").first()).toHaveText("This is what will be public");
}

async function addKey(page: Page, key = KEY): Promise<void> {
  await pub(page).getByRole("button", { name: "Add a key…" }).click();
  await pub(page).getByLabel("The key").fill(key);
  await pub(page).getByRole("button", { name: "Save the key" }).click();
}

test("adding a key: GitHub's form filled in, a bad paste refused, a good one checked and kept on this device only", async ({ page }) => {
  const calls = await github(page);
  await preview(page);
  await pub(page).getByRole("button", { name: "Add a key…" }).click();
  const make = new URL((await pub(page).getByRole("link", { name: "Make a key on GitHub" }).getAttribute("href")) ?? "");
  expect(make.pathname).toBe("/settings/personal-access-tokens/new");
  expect(make.searchParams.get("target_name")).toBe("someone");
  expect(make.searchParams.get("contents")).toBe("write");
  await expect(pub(page)).toContainText("pick someone/my-cycle-in");
  await noViolations(page);

  await pub(page).getByLabel("The key").fill(`ghp_${"a".repeat(36)}`);
  await pub(page).getByRole("button", { name: "Save the key" }).click();
  await expect(pub(page).getByRole("alert")).toContainText("classic key");
  expect(calls).toEqual([]);

  await pub(page).getByLabel("The key").fill(` ${KEY} `);
  await pub(page).getByRole("button", { name: "Save the key" }).click();
  await expect(status(page)).toHaveText("Key saved. It reaches someone/my-cycle-in, and Publish is one tap on this device now.");
  expect(calls).toEqual([{ method: "GET", path: REPO, auth: `Bearer ${KEY}`, body: undefined }]);
  await expect(pub(page)).toContainText("in one commit to someone/my-cycle-in");
  await noViolations(page);

  // Never in a backup.
  await page.goto("./");
  const saving = page.waitForEvent("download");
  await page.locator(".top nav").getByRole("button", { name: "Back up" }).click();
  const file = await (await saving).path();
  expect((await import("node:fs")).readFileSync(file, "utf8")).not.toContain("github_pat_");
});

test("Publish: the post and its photo in one commit on main, and it's recorded with that commit", async ({ page }) => {
  const calls = await github(page);
  await preview(page);
  await addKey(page);
  await expect(status(page)).toContainText("Key saved");
  await pub(page).getByRole("button", { name: "Publish", exact: true }).click();
  await expect(status(page)).toHaveText("Published. It's on your site in a minute or two, at https://someone.github.io/my-cycle-in/posts/2026-12-14-cello/");
  await expect(pub(page)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Cello", exact: true }).last()).toBeVisible();

  const writes = calls.slice(1);
  expect(writes.every((c) => c.auth === `Bearer ${KEY}`)).toBe(true);
  const blobs = writes.filter((c) => c.path.endsWith("/git/blobs")).map((c) => c.body?.["encoding"]);
  expect(blobs.sort()).toEqual(["base64", "utf-8"]);
  const tree = writes.find((c) => c.path.endsWith("/git/trees"))?.body;
  expect(tree?.["base_tree"]).toBe("tree0");
  expect((tree?.["tree"] as { path: string }[]).map((t) => t.path).sort()).toEqual(["posts/2026-12-14-cello/index.md", "posts/2026-12-14-cello/photo-1.jpg"]);
  expect(writes.find((c) => c.path.endsWith("/git/commits"))?.body).toEqual({ message: "Post: Cello", tree: "tree1", parents: ["head1"] });
  expect(writes.at(-1)).toMatchObject({ method: "PATCH", body: { sha: "commit1", force: false } });

  // On the item's page, as a post on the site.
  await expect(page.locator("ul.posts")).toContainText("Cello");
});

test("a refused key: nothing recorded, the reason, and GitHub by hand still there", async ({ page }) => {
  await github(page);
  await preview(page, false);
  await addKey(page);
  await expect(status(page)).toContainText("Key saved");
  await page.unrouteAll();
  await github(page, 401);
  await pub(page).getByRole("button", { name: "Publish", exact: true }).click();
  await expect(pub(page).getByRole("alert")).toContainText("may have expired");
  await expect(pub(page).getByRole("link", { name: "Open GitHub to commit" })).toBeVisible();
  await expect(page.locator("ul.posts")).toHaveCount(0);
  await noViolations(page);

  await pub(page).getByRole("button", { name: "Forget this device's key" }).click();
  await expect(status(page)).toContainText("forgotten");
  await expect(pub(page).getByRole("button", { name: "Add a key…" })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("cycle-in.site-key"))).toBeNull();
});

test("a key that can't reach the repo isn't kept", async ({ page }) => {
  await github(page, 404);
  await preview(page, false);
  await addKey(page);
  await expect(pub(page).getByRole("alert")).toContainText("can't change someone/my-cycle-in");
  expect(await page.evaluate(() => localStorage.getItem("cycle-in.site-key"))).toBeNull();
});

test("the quick starts: O11's last step adds a key, and O13 says which way this device publishes", async ({ page }) => {
  await github(page);
  const card = page.locator(".qs-card");
  await page.getByRole("link", { name: "← board" }).click();
  await page.locator(".top nav").getByRole("button", { name: "What next?" }).click();
  await page.getByRole("button", { name: "Start: Publish your first post" }).click();
  await expect(card).toContainText("nothing is published until you commit it on GitHub");
  await card.getByRole("button", { name: "Add a key…" }).click();
  await expect(card.getByRole("link", { name: "Make a key on GitHub" })).toBeFocused();
  await card.getByRole("button", { name: "Cancel" }).click();
  await expect(card.getByRole("button", { name: "Add a key…" })).toBeFocused();
  await page.locator(".quickstart nav").getByRole("button", { name: "Close" }).click();

  await page.locator(".top nav").getByRole("button", { name: "What next?" }).click();
  await page.getByRole("button", { name: "Again: Start your public site" }).click();
  await card.getByRole("button", { name: "Done, next" }).click();
  await card.getByRole("button", { name: "Next" }).click();
  await expect(card.getByRole("heading").first()).toHaveText("Publish from cycle-in in one tap");
  await card.getByLabel("The key").fill("github_pat_short");
  await card.getByRole("button", { name: "Save the key" }).click();
  await expect(card.getByRole("alert")).toContainText("isn't a whole key");
  await card.getByLabel("The key").fill(KEY);
  await card.getByRole("button", { name: "Save the key" }).click();
  await expect(card).toContainText("This device has a key to someone/my-cycle-in.");
  await noViolations(page);
  await card.getByRole("button", { name: "Done" }).click();

  await page.locator(".top nav").getByRole("button", { name: "What next?" }).click();
  await page.getByRole("button", { name: "Start: Publish your first post" }).click();
  await expect(card).toContainText("until you press Publish, which puts it on your site in one commit");
  await expect(card.getByRole("button", { name: "Add a key…" })).toHaveCount(0);
});
