// Stories O1–O3 (ADR-0024): the QuickStart walkthrough, from an empty cycle-in to items that are due.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const card = (page: Page) => page.locator(".qs-card");
const heading = (page: Page) => card(page).getByRole("heading").first();
const choose = (page: Page, name: string) => card(page).getByRole("button", { name, exact: true }).click();

async function expectNoViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

test("an empty cycle-in opens on the welcome, and I'll find my way is remembered", async ({ page }) => {
  await page.goto("./");
  await expect(heading(page)).toHaveText("Welcome to cycle-in");
  await expectNoViolations(page);
  await choose(page, "Skip");
  await expect(heading(page)).toHaveText("Want help getting started?");
  await expectNoViolations(page);
  await choose(page, "I'll find my way");
  await expect(page.getByText("Nothing in rotation yet")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Nothing in rotation yet")).toBeVisible();
  // It can be opened again from the board.
  await page.getByRole("button", { name: "Walk me through it" }).click();
  await expect(heading(page)).toHaveText("Welcome to cycle-in");
});

test("where your things are kept (O15): from the welcome and back, and from the board's footer", async ({ page }) => {
  await page.goto("./");
  await expect(heading(page)).toHaveText("Welcome to cycle-in");
  await card(page).getByRole("link", { name: "Where your things are kept" }).click();
  const kept = page.getByRole("region", { name: "Where your things are kept" });
  await expect(kept).toContainText("Everything you put in cycle-in stays in this browser, on this device.");
  await expect(kept.locator("li")).toHaveCount(6);
  await expectNoViolations(page);
  // Back to where it was opened, the welcome still there.
  await page.getByRole("link", { name: "← back" }).click();
  await expect(heading(page)).toHaveText("Welcome to cycle-in");
  await choose(page, "Skip");
  await expect(card(page).getByRole("link", { name: "Where your things are kept" })).toBeVisible();
  await choose(page, "I'll find my way");
  await page.locator("footer.page").getByRole("link", { name: "Where your things are kept" }).click();
  await expect(kept).toBeVisible();
  // From History, back is History.
  await page.getByRole("link", { name: "← back" }).click();
  await page.goto("./#history");
  await page.locator("footer.page").getByRole("link", { name: "Where your things are kept" }).click();
  await page.getByRole("link", { name: "← back" }).click();
  await expect(page).toHaveURL(/#history$/);
  await expect(page.locator("footer.page")).toContainText("same event log as the board");
  // It opens at its top, though the link is at the bottom, and back is where you were.
  await page.setViewportSize({ width: 360, height: 300 });
  const link = page.locator("footer.page").getByRole("link", { name: "Where your things are kept" });
  await link.scrollIntoViewIfNeeded();
  const scrolled = await page.evaluate(() => window.scrollY);
  expect(scrolled).toBeGreaterThan(0);
  await link.click();
  await expect(kept).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.getByRole("link", { name: "← back" }).click();
  await expect(link).toBeInViewport();
  // Opened straight from a link, back is the board.
  await page.goto("./#kept");
  await page.reload();
  await page.getByRole("link", { name: "← back" }).click();
  await expect(kept).toHaveCount(0);
  await expect(page.locator("footer.page")).toBeVisible();
});

test("where your things are kept (O15): a form left open on the board is still open on the way back", async ({ page }) => {
  await page.goto("./");
  await choose(page, "Skip");
  await choose(page, "I'll find my way");
  await page.getByRole("button", { name: "Add item…" }).click();
  await page.locator('form[data-form="add"] input[name="name"]').fill("Cello");
  await page.locator('form[data-form="add"] input[name="category"]').fill("Music");
  await page.locator('form[data-form="add"] button[type="submit"]').click();
  await page.locator('[data-action="open-panel-log"]').first().click();
  const form = page.locator('form[data-form="panel-log"]');
  await expect(form).toBeVisible();
  await page.locator("footer.page").getByRole("link", { name: "Where your things are kept" }).click();
  await expect(form).toHaveCount(0);
  await page.getByRole("link", { name: "← back" }).click();
  await expect(form).toBeVisible();
});

// Story O8: the quick starts are there before there's a first item (Ryan, 2026-12-18).
test("the quick starts, from the welcome and from an empty board", async ({ page }) => {
  const list = page.locator(".what-next");
  await page.goto("./");
  await choose(page, "Skip");
  await choose(page, "Show me the quick starts");
  await expect(list).toHaveCount(1);
  await expect(list.getByRole("button", { name: "Start: Start an effort" })).toBeFocused();
  await expectNoViolations(page);
  await list.getByRole("button", { name: "Start: Start your public site" }).click();
  await expect(heading(page)).toHaveText("Start your public site");

  // A reload (a phone dropping the page) picks up on the same step (W18); closed, it stays closed.
  await page.reload();
  await expect(heading(page)).toHaveText("Start your public site");
  await page.locator(".quickstart nav").getByRole("button", { name: "Close" }).click();
  // Come back later: the empty board keeps the list, under the first-run buttons, until it's put away.
  await page.reload();
  await expect(page.getByText("Nothing in rotation yet")).toBeVisible();
  await expect(list).toHaveCount(1);
  await expectNoViolations(page);
  await list.getByRole("button", { name: "Put this away" }).click();
  await expect(list).toHaveCount(0);

  // Asking for it on the welcome shows it even then.
  await page.getByRole("button", { name: "Walk me through it" }).click();
  await choose(page, "Skip");
  await choose(page, "Show me the quick starts");
  await expect(list).toHaveCount(1);
});

test("Ryan's water habit: two daily parts at 9 pm and 7 am, in the category he chose (his first test)", async ({ page }) => {
  await page.goto("./");
  await choose(page, "Skip"); // story M3's background step comes first
  await choose(page, "Walk me through it");
  await expect(heading(page)).toHaveText("Got a skill you'd like to build?");
  await choose(page, "Not right now");
  await choose(page, "A task");
  await card(page).getByLabel("Task").fill("Water glass");
  await choose(page, "Next");
  await expect(heading(page)).toHaveText("What's Water glass part of?");
  await card(page).getByLabel("Category").fill("Health");
  await choose(page, "Next");
  await expect(heading(page)).toHaveText("How often?");
  await choose(page, "Every day");
  await choose(page, "In parts");
  await expect(heading(page)).toHaveText("What are the parts, and when?");
  await expectNoViolations(page);

  await card(page).getByLabel("Part 1").fill("Set out a glass of water");
  await card(page).locator('input[name="part-time-0"]').fill("21:00");
  await card(page).getByLabel("Part 2").fill("Drink the glass of water");
  await card(page).locator('input[name="part-time-1"]').fill("07:00");
  await choose(page, "Next");

  await expect(heading(page)).toHaveText("Here's what I'll add");
  await expect(card(page).locator("li")).toHaveText([
    "Set out a glass of water in Health · Water glass, every day at 21:00",
    "Drink the glass of water in Health · Water glass, every day at 07:00",
  ]);
  await expectNoViolations(page);
  await choose(page, "Add these");
  // Story O7: the last step is a backup plan; Not now goes on, and the board waits until tomorrow.
  await expect(heading(page)).toHaveText("Keep this safe");
  await expect(page.locator(".quickstart nav").getByRole("button")).toHaveCount(0);
  await expectNoViolations(page);
  await choose(page, "Not now");
  await expect(heading(page)).toHaveText("You're set up");
  await expect(card(page)).toContainText("doesn't send reminders yet");
  await choose(page, "Go to my list");

  await expect(page.getByRole("link", { name: "Set out a glass of water" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Drink the glass of water" })).toBeVisible();
  await expect(page.locator(".backup-choice")).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".qs-card")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Drink the glass of water" })).toBeVisible();
});

test("a skill with a video: Start opens branching-video looping that part (O3b)", async ({ page, context }) => {
  await page.goto("./");
  await choose(page, "Skip"); // story M3's background step comes first
  await choose(page, "Walk me through it");
  await card(page).getByLabel("Skill").fill("Cello");
  await choose(page, "Next");
  await choose(page, "Skip for now");
  await choose(page, "Just Cello");
  await expect(heading(page)).toHaveText("How often do you want to come back to Cello?");
  await choose(page, "Every day");
  await choose(page, "A video");

  // Not a YouTube link: it says so and stays.
  await card(page).getByLabel("Link").fill("https://example.com/song");
  await choose(page, "Next");
  await expect(card(page).getByRole("alert")).toContainText("doesn't look like a YouTube link");
  await card(page).getByLabel("Link").fill("https://youtu.be/aqz-KE-bpKQ?si=share");
  await choose(page, "Next");

  await expect(heading(page)).toHaveText("Which part do you want to practise?");
  await card(page).getByLabel("From").fill("1:45");
  await card(page).getByLabel("To").fill("1:30");
  await choose(page, "Next");
  await expect(card(page).getByRole("alert")).toContainText("The end has to come after the start");
  await card(page).getByLabel("From").fill("1:30");
  await card(page).getByLabel("To").fill("1:45");
  await choose(page, "Next");
  await choose(page, "Add these");
  await choose(page, "Not now");
  await choose(page, "Go to my list");

  await page.getByRole("link", { name: "Cello", exact: true }).click();
  await expect(page.locator(".panel.steps")).toContainText("Start opens Practice part on a loop");
  await context.route("https://randallard.github.io/**", (route) => route.fulfill({ status: 200, body: "player" }));
  const [tab] = await Promise.all([
    context.waitForEvent("page"),
    page.locator(".detail").getByRole("button", { name: "Start" }).click(),
  ]);
  await tab.waitForLoadState();
  expect(tab.url()).toBe(
    "https://randallard.github.io/branching-video/player.html?v=aqz-KE-bpKQ&start=90&end=105&title=Cello&loop=1#part"
  );
});

test("Back keeps what was typed, and Close puts it away without adding anything", async ({ page }) => {
  await page.goto("./");
  await choose(page, "Skip"); // story M3's background step comes first
  await choose(page, "Walk me through it");
  await card(page).getByLabel("Skill").fill("Piano");
  await choose(page, "Next");
  await page.locator(".quickstart nav").getByRole("button", { name: "← Back" }).click();
  await expect(card(page).getByLabel("Skill")).toHaveValue("Piano");
  await page.locator(".quickstart nav").getByRole("button", { name: "Close" }).click();
  await expect(page.getByText("Nothing in rotation yet")).toBeVisible();
});

// 2026-12-13: on Ryan's phone (plain http over the home network, so not a secure context) "Add these"
// did nothing: crypto.randomUUID is undefined there and every write threw. This runs the page the
// way his phone saw it.
test("Add these works where the page isn't a secure context (a phone on the dev server)", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "isSecureContext", { value: false });
    Object.defineProperty(Crypto.prototype, "randomUUID", { value: undefined });
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./");
  await choose(page, "Skip"); // story M3's background step comes first
  await choose(page, "Walk me through it");
  await choose(page, "Not right now");
  await choose(page, "A task");
  await card(page).getByLabel("Task").fill("Water glass");
  await choose(page, "Next");
  await expect(heading(page)).toHaveText("What's Water glass part of?");
  await card(page).getByLabel("Category").fill("Health");
  await choose(page, "Next");
  await choose(page, "Every day");
  await choose(page, "In parts");
  await card(page).getByLabel("Part 1").fill("Set out a glass of water");
  await card(page).locator('input[name="part-time-0"]').fill("21:00");
  await card(page).getByLabel("Part 2").fill("Drink the glass of water");
  await card(page).locator('input[name="part-time-1"]').fill("07:00");
  await choose(page, "Next");
  await choose(page, "Add these");
  await choose(page, "Not now");
  await expect(heading(page)).toHaveText("You're set up");
  await choose(page, "Go to my list");
  await expect(page.getByRole("link", { name: "Drink the glass of water" })).toBeVisible();
  expect(errors).toEqual([]);
});

// Ryan, 2026-12-13: the grey example text read as filled in, and leaving it gave "fill in the blanks".
// Examples are now marked "e.g.", a blank part is skipped, and no parts at all says why.
test("a part left blank is skipped, and no parts at all says the grey text is only an example", async ({ page }) => {
  await page.goto("./");
  await choose(page, "Skip"); // story M3's background step comes first
  await choose(page, "Walk me through it");
  await choose(page, "Not right now");
  await choose(page, "A task");
  await card(page).getByLabel("Task").fill("Stretch");
  await choose(page, "Next");
  await choose(page, "Skip for now");
  await choose(page, "Every day");
  await choose(page, "In parts");
  await expect(card(page).getByLabel("Part 1")).toHaveAttribute("placeholder", "e.g. set out a glass of water");
  await choose(page, "Next");
  await expect(card(page).getByRole("alert")).toHaveText("Name at least one part. The grey text is only an example.");
  await card(page).getByLabel("Part 1").fill("30 seconds of stretching");
  await choose(page, "Next");
  await expect(card(page).locator("li")).toHaveText(["30 seconds of stretching in General · Stretch, every day"]);
});

// Story O14 (ADR-0048), from Ryan's phone run (UAT findings 5 and 22): Cello then Practice made two
// unrelated categories, and a task made a category of its own name.
test("what you do for a skill goes under it; anything else says what it's part of, or is skipped and moved later", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.backup", JSON.stringify({ how: "email", plan: "weekly" }));
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  await choose(page, "Skip");
  await choose(page, "Walk me through it");
  await card(page).getByLabel("Skill").fill("Cello");
  await choose(page, "Next");
  await expect(heading(page)).toHaveText("What's Cello part of?");
  await expectNoViolations(page);
  await choose(page, "Skip for now");
  await expect(heading(page)).toHaveText("What do you do to work on Cello?");
  await expectNoViolations(page);
  await card(page).getByLabel("What you do").fill("Practice");
  await choose(page, "Next");
  await expect(heading(page)).toHaveText("How often do you want to come back to Practice?");
  await choose(page, "Every day");
  await choose(page, "In parts");
  await card(page).getByLabel("Part 1").fill("Morning practice");
  await card(page).getByLabel("Part 2").fill("Evening practice");
  await choose(page, "Add a part");
  await expect(card(page).getByLabel("Part 2")).toHaveValue("Evening practice");
  await choose(page, "Next");

  await expect(heading(page)).toHaveText("Anything else you want to keep up with?");
  await choose(page, "A task");
  await card(page).getByLabel("Task").fill("Walk the puppy");
  await choose(page, "Next");
  // The skill just named is offered, though nothing is saved yet.
  await expect(card(page).getByRole("group", { name: "Categories you have" }).getByRole("button")).toHaveText(["Cello"]);
  await expectNoViolations(page);
  await choose(page, "Skip for now");
  await choose(page, "Every week");
  await expect(card(page).locator("ul.qs-plan li")).toHaveText([
    "Morning practice in Cello · Practice, every day",
    "Evening practice in Cello · Practice, every day",
    "Walk the puppy in General, every week",
  ]);
  await choose(page, "Add these");
  await choose(page, "Go to my list");

  // Later: log some time, then move it out of General and bring the time along.
  await page.getByRole("link", { name: "Walk the puppy" }).click();
  await page.locator(".detail").getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.getByText(/done · 5m to General/)).toBeVisible();
  await page.getByRole("button", { name: "Change category…" }).click();
  const form = page.locator('form[data-form="category"]');
  await expect(form.getByRole("checkbox", { name: "bring what it logged along (5m)" })).toBeChecked();
  await expectNoViolations(page);
  await form.locator('input[name="category"]').fill("farm");
  await form.getByRole("button", { name: "Change" }).click();
  await expect(page.getByText('moved "Walk the puppy" to farm, with what it logged')).toBeVisible();
  await expect(page.locator(".detmeta")).toContainText("farm");
  // Then to Cello, typed in lower case, leaving the time where it is.
  await page.getByRole("button", { name: "Change category…" }).click();
  await form.locator('input[name="category"]').fill("cello");
  await form.getByRole("checkbox").uncheck();
  await form.getByRole("button", { name: "Change" }).click();
  await expect(page.locator(".detmeta")).toContainText("Cello");
  await page.goto("./#history");
  await page.getByRole("button", { name: "Time only" }).click();
  await expect(page.locator('section[aria-label="Log entries"] tbody tr')).toContainText("farm (was General)");
});

test("Add item… can leave the category blank, which means General", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
  });
  await page.goto("./");
  await page.getByRole("button", { name: "Add item…" }).click();
  await page.locator('form[data-form="add"] input[name="name"]').fill("Fix the sink");
  await page.locator('form[data-form="add"] button[type="submit"]').click();
  await expect(page.getByText('added "Fix the sink" to General')).toBeVisible();
});

// Ryan's phone run, 2026-12-18 (UAT findings 28 to 31): Ukulele couldn't be put under Music from the
// QuickStart, the balance said Music got none of its time, and two "Morning" cards looked alike.
test("Ukulele goes under Music, whose balance counts its time; each card says which item it is", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
    localStorage.setItem("cycle-in.backup", JSON.stringify({ how: "email", plan: "weekly" }));
  });
  await page.clock.install({ time: new Date(2026, 11, 18, 14, 0) });
  await page.setViewportSize({ width: 390, height: 844 });
  const at = new Date(2026, 11, 18, 8, 0).toISOString();
  const morning = (id: string, category: string, subCategory: string) => ({
    id: `add-${id}`, at, v: 1, kind: "item-added",
    item: { id, name: "Morning", category, subCategory, cadence: { kind: "daily", atTime: { hour: 11, minute: 30 } } },
  });
  const events = [morning("a", "LGD training", "Walk around property"), morning("b", "Music", "Practice Cello")];
  await page.goto("./");
  await page.locator("#import-file").setInputFiles({
    name: "b.json", mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ format: "cycle-in-events", bundleVersion: 1, exportedAt: at, events })),
  });
  await expect(page.locator(".strip .card small")).toHaveText([
    /Walk around property · daily · 11:30.* — it went by|Practice Cello · daily · 11:30.* — it went by/,
    /Walk around property · daily · 11:30.* — it went by|Practice Cello · daily · 11:30.* — it went by/,
  ]);

  await page.getByRole("button", { name: "QuickStart", exact: true }).click();
  await choose(page, "Skip");
  await choose(page, "Walk me through it");
  await card(page).getByLabel("Skill").fill("Ukulele");
  await choose(page, "Next");
  await expect(heading(page)).toHaveText("What's Ukulele part of?");
  await choose(page, "Music");
  await card(page).getByLabel("What you do").fill("Practice");
  await choose(page, "Next");
  await choose(page, "Every week");
  await choose(page, "Not yet");
  await expect(card(page).locator("ul.qs-plan li")).toHaveText(["Ukulele goes under Music", "Practice in Ukulele, every week"]);
  await choose(page, "Add these");
  await choose(page, "Go to my list");
  await page.locator("li.item", { hasText: "Practice" }).getByRole("button", { name: "Done", exact: true }).click();

  const groups = page.locator(".balance .leggroup");
  await expect(groups).toHaveCount(2);
  const music = groups.filter({ hasText: "Music" }).locator(".leg");
  await expect(music).toHaveCount(2);
  await expect(music.nth(0)).toContainText("Music");
  await expect(music.nth(0)).toContainText("5m today");
  await expect(music.nth(1)).toContainText("Ukulele");
  await expect(page.locator(".balance .tick")).toHaveCount(1);
  // UAT finding 35: a category in the balance opens its focus page, from its name or its part of the bar.
  await music.nth(1).click();
  await expect(page).toHaveURL(/#focus\/Ukulele$/);
  await page.getByRole("link", { name: "← all categories" }).click();
  await page.locator(".balance .seg").first().click();
  await expect(page).toHaveURL(/#focus\/Music$/);
  await page.getByRole("link", { name: "← all categories" }).click();

  // UAT finding 33: a panel links to its focus page, except on that page.
  const panel = page.locator(".panel").filter({ has: page.getByRole("heading", { name: "Music", exact: true }) });
  await panel.getByRole("link", { name: "focus →" }).click();
  await expect(page.getByRole("link", { name: "← all categories" })).toBeVisible();
  await expect(panel).toBeVisible();
  await expect(page.getByRole("link", { name: "focus →" })).toHaveCount(0);
  await page.getByRole("link", { name: "← all categories" }).click();
  await expect(panel.getByRole("link", { name: "focus →" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await expectNoViolations(page);
});
