// Story C2 (ADR-0023): a step of an imported show can be marked "practise on a loop", and Start
// then opens branching-video's C1 loop link for it in a new tab.
import { expect, test } from "@playwright/test";

// The QuickStart (O1) opens an empty cycle-in on its welcome. These tests start from the board.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
  });
});

const PLAYER = "https://example.com/branching-video/player.html?config=live/cello.json";

const bundle = {
  format: "cycle-in-events",
  bundleVersion: 1,
  exportedAt: "2026-12-06T00:00:00.000Z",
  events: [
    {
      id: "add-cello",
      at: "2026-12-06T00:00:00.000Z",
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
  ],
};

test("a looped step opens on a loop from Start, and the choice is an edit you can undo", async ({ page, context }) => {
  page.on("dialog", (d) => void d.accept());
  await page.goto("./");
  await page.locator("#import-file").setInputFiles({
    name: "cello.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(bundle)),
  });
  await page.getByRole("link", { name: "Cello accompaniment" }).click();

  // Mark the chorus. A non-web player link is refused, with the form left open.
  await page.getByRole("button", { name: "loop this step: Chorus" }).click();
  const form = page.locator('form[data-form="loop"]');
  await form.locator('input[name="playerUrl"]').fill("javascript:alert(1)");
  await form.locator('input[name="playerUrl"]').evaluate((el: HTMLInputElement) => {
    el.removeAttribute("pattern");
    el.type = "text";
  });
  await form.getByRole("button", { name: "Loop this step" }).click();
  await expect(page.locator("p.status")).toContainText("needs to start with http");
  await expect(form).toBeVisible();

  await form.locator('input[name="playerUrl"]').fill(PLAYER);
  await form.getByRole("button", { name: "Loop this step" }).click();
  await expect(page.locator(".panel.steps")).toContainText("Start opens Chorus on a loop");

  // Start opens the C1 link in a new tab (the page itself is never loaded: it's not ours).
  await context.route("https://example.com/**", (route) => route.fulfill({ status: 200, body: "player" }));
  const [tab] = await Promise.all([
    context.waitForEvent("page"),
    page.locator(".detail").getByRole("button", { name: "Start" }).click(),
  ]);
  await tab.waitForLoadState();
  expect(tab.url()).toBe(
    "https://example.com/branching-video/player.html?config=live%2Fcello.json&loop=1#chorus"
  );
  await expect(page.locator("p.status")).toContainText("Chorus is looping in a new tab");
  await tab.close();

  // Moving the loop to another step keeps the player link, already filled in.
  await page.getByRole("button", { name: "loop this step: Verse" }).click();
  await expect(form.locator('input[name="playerUrl"]')).toHaveValue(PLAYER);
  await form.getByRole("button", { name: "Loop this step" }).click();
  await expect(page.locator(".panel.steps")).toContainText("Start opens Verse on a loop");

  // Stop looping: Start goes back to only recording the start.
  await page.getByRole("button", { name: "Stop looping" }).click();
  await expect(page.locator(".panel.steps")).not.toContainText("on a loop");
  let opened = false;
  context.on("page", () => {
    opened = true;
  });
  await page.locator(".detail").getByRole("button", { name: "Start" }).click();
  await expect(page.locator("p.status")).toContainText("mark it done when you finish");
  expect(opened).toBe(false);
});
