// Story T1 (ADR-0028, ADR-0045): a plain Done logs 5 minutes to the item's category, or the time
// since an open Start; Change time, in the line after it
// (ADR-0066), chooses: since Start, an amount, no time, or other.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { partOf } from "./partof";
import { timeOf } from "./yourtime";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
  });
});

async function add(page: Page, name: string, category: string): Promise<void> {
  await page.getByRole("button", { name: "Add item…" }).click();
  const form = page.locator('form[data-form="add"]');
  await form.locator('input[name="name"]').fill(name);
  await partOf(form, category);
  await form.locator('button[type="submit"]').click();
}


test("Done logs five minutes, Change time chooses again, and logged time isn't counted twice", async ({ page }) => {
  await page.goto("./");
  await add(page, "Water the plants", "home");
  await add(page, "Sweep", "home");
  await add(page, "Scales", "music");
  await add(page, "Stretch", "health");

  // A plain Done: 5 minutes to home.
  await page.locator("li.item", { hasText: "Water the plants" }).getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.getByText(/done · 5m to home/)).toBeVisible();
  await expect(timeOf(page, "home")).toHaveText("5 min");

  // Changed to 30 minutes for Sweep: 30 in all, not 5 and 30, and Undo still takes it all back.
  await page.locator("li.item", { hasText: "Sweep" }).getByRole("button", { name: "Done", exact: true }).click();
  await expect(timeOf(page, "home")).toHaveText("10 min");
  await page.getByRole("button", { name: "Change time for Sweep" }).click();
  await expect(page.getByRole("group", { name: "How long Sweep took" })).toBeVisible();
  await expectNoViolations(page);
  await page.getByRole("group", { name: "How long Sweep took" }).getByRole("button", { name: "30m" }).click();
  await expect(page.getByText(/"Sweep" done · 30m to home/)).toBeVisible();
  await expect(timeOf(page, "home")).toHaveText("35 min");

  // No time.
  await page.getByRole("button", { name: "Undo: put back Sweep" }).click();
  await expect(timeOf(page, "home")).toHaveText("5 min");
  await page.locator("li.item", { hasText: "Scales" }).getByRole("button", { name: "Done", exact: true }).click();
  await page.getByRole("button", { name: "Change time for Scales" }).click();
  await page.getByRole("button", { name: "no time" }).click();
  await expect(page.getByText(/done, no time logged/)).toBeVisible();
  await expect(timeOf(page, "music")).toHaveText("none yet");

  // Start, then Change time offers "since Start"; other… takes any minutes.
  await page.getByRole("link", { name: "Stretch" }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await page.getByRole("button", { name: "Change time for Stretch" }).click();
  await expect(page.getByRole("button", { name: /since Start · 1m/ })).toBeVisible();
  await page.getByRole("button", { name: "other…" }).click();
  await page.locator('form[data-form="done-other"] input[name="minutes"]').fill("12");
  await page.locator('form[data-form="done-other"]').getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(/done · 12m to health/)).toBeVisible();
  // The Done is one visit, with its range, not two.
  await expect(page.locator("ul.detlog.visits > li")).toHaveCount(1);
});

test("a plain Done after Log time… adds nothing more", async ({ page }) => {
  await page.goto("./");
  await add(page, "Practice", "music");
  const row = page.locator("li.item", { hasText: "Practice" });
  await row.getByRole("button", { name: "More actions for Practice" }).click();
  await page.getByRole("button", { name: "Log time…" }).first().click();
  await page.locator('form[data-form="log"] input[name="minutes"]').fill("20");
  await page.locator('form[data-form="log"]').getByRole("button", { name: "Save log" }).click();
  await row.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.getByText(/done · 20m already logged today/)).toBeVisible();
  await expect(timeOf(page, "music")).toHaveText("20 min");
});

// ADR-0045: a plain Done after Start ends it, logging the time since; and Done says so on itself,
// since the status line can be off screen on a phone.
test("a plain Done after Start logs the time since it, and the button shows a tick for a moment", async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 17, 12, 39) });
  await page.goto("./");
  await add(page, "Take Beatrice around", "farm");
  await page.getByRole("link", { name: "Take Beatrice around" }).click();
  await expect(page.locator(".detail .micro")).toHaveText("Item");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.clock.fastForward("35:00");
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.getByRole("button", { name: "Done ✓", exact: true })).toBeVisible();
  await expect(page.getByText(/done · 35m since Start to farm/)).toBeVisible();
  await expect(page.locator("ul.detlog").first()).toContainText("35m");
  await page.clock.fastForward(2000);
  await expect(page.getByRole("button", { name: "Done", exact: true })).toBeVisible();
  // A second Done has no open Start: nothing more is logged.
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.getByText(/done · 35m already logged today/)).toBeVisible();
});

async function expectNoViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

// The tick's end once drew the whole page again, which wiped a form typed into just after a Done.
test("what's typed right after a Done is kept when its tick ends", async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 18, 12, 0) });
  await page.goto("./");
  await add(page, "Take Beatrice around", "farm");
  await page.getByRole("link", { name: "Take Beatrice around" }).click();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.getByRole("button", { name: "Done ✓", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Add check-in…" }).click();
  const note = page.locator('form[data-form="checkin"] input[name="notes"]');
  await note.fill("she found the creek");
  await page.clock.fastForward(2000);
  await expect(page.getByRole("button", { name: "Done", exact: true })).toBeVisible();
  await expect(note).toHaveValue("she found the creek");
});

// Story T6, from Ryan's phone run (UAT finding 6): once an item is done it leaves the focus page's
// list ("Caught up here for now"), so the focus page keeps a "Done today" list, linked to each item.
test("the focus page keeps today's done items, linked, with their time", async ({ page }) => {
  await page.goto("./");
  await add(page, "Walk the puppy", "farm");
  await add(page, "Feed the chickens", "farm");
  await page.goto("./#focus/farm");
  const panel = page.locator('section.panel:has(h2:text-is("farm"))');
  await expect(panel.locator(".donetoday")).toHaveCount(0);
  await panel.locator("li.item", { hasText: "Walk the puppy" }).getByRole("button", { name: "Done", exact: true }).click();
  const done = panel.locator(".donetoday");
  await expect(done.getByRole("heading", { name: "Done today" })).toBeVisible();
  await expect(done.getByRole("listitem")).toHaveText([/Walk the puppy\s+5m ›/]);
  // Still on the list: the one not done.
  await expect(panel.locator("li.item", { hasText: "Feed the chickens" })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  await done.getByRole("link", { name: /^Walk the puppy/ }).click();
  await expect(page).toHaveURL(/#item\//);
  // Not on the board: only the category's page.
  await page.goto("./");
  await expect(page.locator(".donetoday")).toHaveCount(0);
});

// ADR-0066: Undo and Change time are at the foot of the screen after a Done, wherever it was tapped.
test("after a Done, its line is on the screen even from far down the list, and what comes first is first", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 });
  await page.clock.install({ time: new Date(2026, 11, 23, 9, 40) });
  await page.goto("./");
  const at = "2026-12-01T10:00:00.000Z";
  const item = (id: string, name: string, cadence: object) => ({ id: `a-${id}`, at, v: 1, kind: "item-added", item: { id, name, category: "Home", cadence } });
  const events = [
    item("sink", "Fix the sink", { kind: "one-off", due: "2026-12-24" }),
    item("dog", "Feed the dog", { kind: "daily", atTime: { hour: 8, minute: 15 } }),
    item("eve", "Feed the dog again", { kind: "daily", atTime: { hour: 21, minute: 0 } }),
    ...Array.from({ length: 14 }, (_, i) => item(`x${String(i)}`, `Chore ${String(i)}`, { kind: "daily" })),
  ];
  await page.locator("#import-file").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ format: "cycle-in-events", bundleVersion: 1, exportedAt: at, events })) });
  await expect(page.getByRole("region", { name: "First" }).locator("li.item b")).toHaveText(["Feed the dog", "Fix the sink"]);
  await expect(page.locator(".later summary")).toHaveText(/^Later: Feed the dog again, 9:00/);
  // Eight more fit; the other six are a tap away, not left out without a word.
  await page.getByRole("button", { name: "6 more are due" }).click();
  await expect(page.locator(".group li.item")).toHaveCount(14);
  await expectNoViolations(page);
  const last = page.locator(".group li.item").last();
  await last.scrollIntoViewIfNeeded();
  await last.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.getByRole("button", { name: /^Undo/ })).toBeInViewport();
  const change = page.getByRole("button", { name: /^Change time for/ });
  await expect(change).toBeInViewport();
  await change.click();
  await expect(page.getByRole("button", { name: "30m" })).toBeInViewport();
  await expectNoViolations(page);
  // Early: what's for later can be done now.
  await page.locator(".later summary").click();
  await page.locator(".later li.item").getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.locator(".later")).toHaveCount(0);
});
