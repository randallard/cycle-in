import type { Page } from "@playwright/test";

/** Open the board's More, which holds what isn't used every day. On a page without one, nothing. */
export async function openMore(page: Page): Promise<void> {
  await page.locator(".top").first().waitFor(); // drawn, so there's a More to look for
  const more = page.locator("details.more-menu");
  if ((await more.count()) === 0) return;
  if (!(await more.evaluate((d) => d instanceof HTMLDetailsElement && d.open))) await more.locator("summary").click();
}
