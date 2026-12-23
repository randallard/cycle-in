import type { Page } from "@playwright/test";

/** Open the board's More, which holds what isn't used every day. It waits for the board: just after
 * "← board", the page left is still the one showing. */
export async function openMore(page: Page): Promise<void> {
  const more = page.locator("details.more-menu");
  await more.waitFor();
  if (!(await more.evaluate((d) => d instanceof HTMLDetailsElement && d.open))) await more.locator("summary").click();
}
