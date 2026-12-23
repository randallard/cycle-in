// Story C5: history shows each check-in as what it is. A link shows the link, a note the note,
// both show both, and neither shows its time or the range of the visit it closed. Check-ins on a
// step group under that step, and a check-in made while a step loops (C2) attaches to it.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
  });
});

// Noon today, local time (or yesterday's, until 1 pm), so a visit's start and end share a day
// and everything sits inside History's last 14 days.
const noon = new Date();
noon.setHours(12, 0, 0, 0);
// The fixture spans noon to 12:25, so use yesterday unless all of it is already past (it failed
// between noon and 12:25 local, when the check-in was still in the future).
if (noon.getTime() + 60 * 60_000 > Date.now()) noon.setDate(noon.getDate() - 1);
const at = (minutes: number): string => new Date(noon.getTime() + minutes * 60_000).toISOString();

const logged = (id: string, minutes: number, extra: Record<string, string>) => ({
  id,
  at: at(minutes),
  v: 1,
  kind: "time-logged",
  entryId: `entry-${id}`,
  category: "music",
  itemId: "cello",
  ...extra,
});

const bundle = {
  format: "cycle-in-events",
  bundleVersion: 1,
  exportedAt: at(0),
  events: [
    {
      id: "add-cello",
      at: at(-600),
      v: 1,
      kind: "item-added",
      item: {
        id: "cello",
        name: "Cello accompaniment",
        category: "music",
        cadence: { kind: "daily" },
        bvSource: {
          showId: "cello",
          showTitle: "Cello",
          steps: [
            { nodeId: "verse", title: "Verse", videoId: "AAAAAAAAAAA", start: 0, end: 30 },
            { nodeId: "chorus", title: "Chorus", videoId: "AAAAAAAAAAA", start: 30, end: 60 },
          ],
        },
      },
    },
    {
      id: "loop-chorus",
      at: at(-500),
      v: 1,
      kind: "loop-step-set",
      itemId: "cello",
      nodeId: "chorus",
      playerUrl: "https://example.com/branching-video/player.html?config=live/cello.json",
    },
    logged("verse-link", -240, { nodeId: "verse", link: "https://example.com/take-1" }),
    logged("loose-note", -180, { notes: "warm-up only" }),
    logged("loose-both", -120, { notes: "bar 12 clean", link: "https://example.com/take-2" }),
    // A Start, then a bare check-in 25 minutes later: the check-in shows the visit's range.
    { id: "start", at: at(0), v: 1, kind: "item-started", itemId: "cello" },
    logged("chorus-bare", 25, { nodeId: "chorus" }),
  ],
};

// ADR-0019: the check-in rows, groups and links pass axe in light and dark.
async function expectNoViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

const range = /\d{1,2}:\d{2}\s?[AaPp]?\.?[Mm]?\.?\s?–\s?\d{1,2}:\d{2}/;

test("each check-in shows its link, note, both or time, grouped under its step", async ({ page }) => {
  await page.goto("./");
  await page.locator("#import-file").setInputFiles({
    name: "cello.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(bundle)),
  });
  await page.getByRole("link", { name: "Cello accompaniment" }).click();

  // The item page: check-ins on a step group under it, in step order; the rest follow.
  const groups = page.locator("ul.stepgroups > li.stepgroup");
  await expect(groups).toHaveCount(2);
  await expect(groups.nth(0)).toContainText("step 1 · Verse");
  await expect(groups.nth(0).getByRole("link", { name: "example.com/take-1 ↗" })).toHaveAttribute(
    "href",
    "https://example.com/take-1"
  );
  await expect(groups.nth(1)).toContainText("step 2 · Chorus");
  await expect(groups.nth(1)).toContainText("⟲ looping");
  await expect(groups.nth(1).locator(".citime")).toHaveText(range);
  const loose = page.locator("ul.stepgroups + ul.detlog > li");
  await expect(loose).toHaveCount(2);
  await expect(loose.nth(0)).toContainText("bar 12 clean");
  await expect(loose.nth(0).getByRole("link", { name: "example.com/take-2 ↗" })).toBeVisible();
  await expect(loose.nth(1)).toContainText("warm-up only");
  await expectNoViolations(page);

  // A new check-in while the chorus loops attaches to the chorus.
  await page.getByRole("button", { name: "Log time…" }).click();
  await expect(page.locator('form[data-form="checkin"]')).toContainText("It goes with step 2 · Chorus (looping).");
  await page.locator('form[data-form="checkin"] input[name="notes"]').fill("chorus again");
  await page.locator('form[data-form="checkin"]').getByRole("button", { name: "Save", exact: true }).click();
  await expect(groups.nth(1)).toContainText("chorus again");

  // The History page's entries table shows the same, with the item and its step.
  await page.goto("./#history");
  await page.getByRole("button", { name: "Time only" }).click(); // T4: time entries, not item changes
  const rows = page.locator('section[aria-label="Log entries"] tbody tr');
  await expect(rows).toHaveCount(5);
  // T7: a bare check-in's time range is under When, and said once.
  const bare = rows.filter({ has: page.locator(".tod", { hasText: range }) });
  await expect(bare).toHaveCount(1);
  await expect(bare).toContainText("Cello accompaniment");
  await expect(bare).toContainText("step 2 · Chorus");
  await expect(rows.locator(".citime")).toHaveCount(0);
  await expect(rows.filter({ hasText: "warm-up only" })).toHaveCount(1);
  const both = rows.filter({ hasText: "bar 12 clean" });
  await expect(both.getByRole("link", { name: "example.com/take-2 ↗" })).toBeVisible();
  await expect(rows.filter({ hasText: "step 1 · Verse" }).getByRole("link", { name: "example.com/take-1 ↗" })).toBeVisible();
  await expectNoViolations(page);
});
