// Story J2 (ADR-0080, ADR-0081): demo mode leaves out what's private, everywhere, and loses nothing.
import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { openMore } from "./more";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
  });
});

const at = (n: number): string => new Date(Date.now() - 3_600_000 + n * 1000).toISOString();
const item = (id: string, name: string, category: string) => ({ kind: "item-added", item: { id, name, category, cadence: { kind: "daily" } } });
const LOG = [
  item("scales", "Scales", "Music"),
  item("hush", "Hushed thing", "Music"),
  item("talk", "Talk it over", "Therapy"),
  item("dishes", "Dishes", "Home"),
  { kind: "time-logged", entryId: "t1", category: "Therapy", itemId: "talk", minutes: 50 },
  { kind: "time-logged", entryId: "t2", category: "Music", itemId: "scales", minutes: 20 },
  { kind: "sharing-set", repo: "https://github.com/a-pair/things", person: "me", name: "Robin" },
  { kind: "item-shared", itemId: "dishes", name: "Dishes", cadence: { kind: "daily" } },
  { kind: "post-saved", postId: "p", itemId: "talk", title: "About Therapy", tags: [], notes: "", photos: [] },
].map((e, i) => ({ ...e, id: `d${String(i)}`, at: at(i), v: 1 }));

const SECRETS = /Hushed|Talk it over|Therapy|Dishes|Robin|a-pair/;

async function start(page: Page): Promise<void> {
  await page.goto("./");
  await page.locator("#import-file").setInputFiles({
    name: "log.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ format: "cycle-in-events", bundleVersion: 1, exportedAt: at(99), events: LOG })),
  });
  await expect(page.getByRole("link", { name: "Scales" }).first()).toBeVisible();
}

async function markAndTurnOn(page: Page): Promise<void> {
  await page.goto("./#private");
  await page.getByLabel("Therapy", { exact: true }).check();
  await page.getByLabel("Hushed thing").check();
  // A private category covers what's in it, so that isn't listed again.
  await expect(page.locator(".marks")).toContainText("and everything in it (1 item)");
  await expect(page.getByRole("checkbox", { name: /Talk it over/ })).toHaveCount(0);
  await expect(page.getByRole("checkbox", { name: /Dishes/ })).toBeDisabled();
  await expect(page.locator(".demo-switch")).toContainText("It will show 1 item (3 hidden)");
  await page.getByRole("button", { name: "Turn on demo mode" }).click();
  await expect(page.locator(".demo-bar")).toBeVisible();
}

test("the Private page marks things, and demo mode names none of them on any page", async ({ page }) => {
  await start(page);
  await markAndTurnOn(page);
  for (const hash of ["#", "#history", "#saved", "#sharing", "#private", "#item/scales", "#item/talk", "#focus/Therapy", "#focus/Music"]) {
    await page.goto(`./${hash}`);
    await expect(page.locator(".demo-bar")).toBeVisible();
    await expect(page.locator("#app .board")).toBeVisible();
    // The whole document, so hidden menus, lists of suggestions and labels count too.
    expect(await page.content(), hash).not.toMatch(SECRETS);
  }
  await page.goto("./#focus/Therapy");
  await expect(page).not.toHaveURL(/Therapy/);
  await page.goto("./#history");
  await expect(page.locator(".history")).toContainText("Scales");
});

test("it stays on after a reload, the back button shows nothing private, and turning it off brings all of it back", async ({ page }) => {
  await start(page);
  await page.goto("./#focus/Therapy");
  await markAndTurnOn(page);
  await page.reload();
  await expect(page.locator(".demo-bar")).toBeVisible();
  await page.goBack();
  expect(await page.locator("body").innerText()).not.toMatch(SECRETS);
  await page.locator(".demo-bar a").click();
  await page.getByRole("button", { name: "Turn off and show everything" }).click();
  await expect(page.locator(".demo-bar")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Talk it over" }).first()).toBeVisible();
});

test("another tab follows at once", async ({ page, context }) => {
  await start(page);
  const other = await context.newPage();
  await other.goto("./");
  await expect(other.getByRole("link", { name: "Talk it over" }).first()).toBeVisible();
  await markAndTurnOn(page);
  await expect(other.locator(".demo-bar")).toBeVisible();
  await expect(other.getByRole("link", { name: "Talk it over" })).toHaveCount(0);
});

test("a backup made in demo mode holds everything, and what's done in it is kept", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.backup", JSON.stringify({ how: "folder", plan: "weekly" }));
  });
  await start(page);
  await markAndTurnOn(page);
  await page.locator('[data-action="done"]').first().click();
  await openMore(page);
  const saving = page.waitForEvent("download");
  await page.getByRole("button", { name: "Back up", exact: true }).click();
  const file = readFileSync(await (await saving).path(), "utf8");
  expect(file).toContain("Talk it over");
  expect(file).toContain("category-private");
  expect(file).toContain("item-done");
});

test("an unfinished post about something private is neither shown nor lost", async ({ page }) => {
  await start(page);
  await page.goto("./#item/talk");
  await page.evaluate(() => {
    localStorage.setItem("cycle-in.post-draft", JSON.stringify({ itemId: "talk", fields: { title: "Kept words", tags: "", video: "", notes: "" }, photos: [] }));
  });
  await page.reload();
  const draft = (): Promise<string | null> => page.evaluate(() => localStorage.getItem("cycle-in.post-draft"));
  await markAndTurnOn(page);
  expect(await page.content()).not.toContain("Kept words");
  expect(await draft()).toContain("Kept words");
});

test("the Private page and demo mode's are accessible", async ({ page }) => {
  await start(page);
  await page.goto("./#private");
  const check = async (): Promise<void> => {
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  };
  await expect(page.getByLabel("Therapy", { exact: true })).toBeVisible();
  await check();
  await markAndTurnOn(page);
  await check();
  await page.goto("./#private");
  await check();
});

test("a private background never shows in demo mode, nor in its list", async ({ page }) => {
  await start(page);
  await openMore(page);
  await page.getByRole("button", { name: "Background…" }).click();
  const jpeg = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 40;
    return c.toDataURL("image/jpeg").split(",")[1] ?? "";
  });
  await page.locator('input[data-bg="upload"]').setInputFiles({ name: "a.jpg", mimeType: "image/jpeg", buffer: Buffer.from(jpeg, "base64") });
  const mark = page.getByRole("checkbox", { name: /^Private: the photo/ });
  await expect(mark).not.toBeChecked();
  await mark.check();
  await expect(mark).toBeChecked();
  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.locator("#bg img").first()).toBeAttached();
  await markAndTurnOn(page);
  await openMore(page);
  await page.getByRole("button", { name: "Background…" }).click();
  await expect(page.locator("dialog.bgd")).toBeVisible();
  await expect(page.locator(".bgd-list li")).toHaveCount(0);
  await expect(page.locator("#bg img")).toHaveCount(0);
});

// Ryan's phone, 2026-12-24: a third button pushed each photo into the next.
test("each photo in Background keeps to its own column", async ({ page }) => {
  await start(page);
  await openMore(page);
  await page.getByRole("button", { name: "Background…" }).click();
  for (let i = 1; i <= 4; i++) {
    const jpeg = await page.evaluate((n) => {
      const c = document.createElement("canvas");
      c.width = 60;
      c.height = 20 * n;
      return c.toDataURL("image/jpeg").split(",")[1] ?? "";
    }, i);
    await page.locator('input[data-bg="upload"]').setInputFiles({ name: "a.jpg", mimeType: "image/jpeg", buffer: Buffer.from(jpeg, "base64") });
    await expect(page.locator(".bgd-list li")).toHaveCount(i);
  }
  await page.locator('.bgd-list input[type="checkbox"]').first().check();
  const spills = await page.locator("dialog.bgd").evaluate((d) => {
    const out: string[] = [];
    if (d.scrollWidth > d.clientWidth) out.push("the dialog scrolls sideways");
    for (const li of d.querySelectorAll(".bgd-list li")) {
      const box = li.getBoundingClientRect();
      for (const el of li.querySelectorAll("*")) if (el.getBoundingClientRect().right > box.right + 1) out.push(el.outerHTML.slice(0, 80));
    }
    return out;
  });
  expect(spills).toEqual([]);
});

// Ryan's phone, 2026-12-24: a cat's nose was the subject, and the list showed his chest.
test("a photo in Background's list is cropped around its subject", async ({ page }) => {
  await start(page);
  await openMore(page);
  await page.getByRole("button", { name: "Background…" }).click();
  // Tall, so a 3:2 crop of it has to choose a part.
  const jpeg = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 100;
    c.height = 400;
    return c.toDataURL("image/jpeg").split(",")[1] ?? "";
  });
  await page.locator('input[data-bg="upload"]').setInputFiles({ name: "a.jpg", mimeType: "image/jpeg", buffer: Buffer.from(jpeg, "base64") });
  const thumb = page.locator(".bgd-list img");
  const y = (): Promise<number> => thumb.evaluate((i) => Number.parseFloat(getComputedStyle(i).objectPosition.split(" ")[1] ?? ""));
  await expect.poll(y).toBe(50);
  await page.locator('[data-bg="pick"]').focus();
  for (let i = 0; i < 9; i++) await page.keyboard.press("ArrowUp");
  await expect.poll(y).toBeLessThan(5);
});

test("scrolling past the end of Background leaves the page behind where it was", async ({ page, isMobile }) => {
  test.skip(isMobile, "the wheel is a computer's; on a phone the page is held still by CSS, checked below");
  await start(page);
  await page.setViewportSize({ width: 600, height: 400 });
  await openMore(page);
  await page.getByRole("button", { name: "Background…" }).click();
  await page.locator("dialog.bgd").hover();
  const before = await page.evaluate(() => window.scrollY);
  for (let i = 0; i < 12; i++) await page.mouse.wheel(0, 400);
  await expect.poll(() => page.locator("dialog.bgd").evaluate((d) => d.scrollTop + d.clientHeight >= d.scrollHeight - 1)).toBe(true);
  await page.mouse.wheel(0, 400);
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
});

test("on a phone, the page behind Background can't scroll until it's closed", async ({ page, isMobile }) => {
  test.skip(!isMobile, "a phone's");
  await start(page);
  await openMore(page);
  await page.getByRole("button", { name: "Background…" }).click();
  const held = (): Promise<string> => page.evaluate(() => getComputedStyle(document.documentElement).overflowY);
  expect(await held()).toBe("hidden");
  await page.getByRole("button", { name: "Close" }).click();
  expect(await held()).not.toBe("hidden");
});
