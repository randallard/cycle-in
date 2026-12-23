import { expect, type Page } from "@playwright/test";
import { partOf } from "./partof";

const card = (page: Page) => page.locator(".qs-card");

/** Answer the QuickStart's three questions, from the first, as far as "It's on your list". Without a
 * category it's left, and goes in General; `effort` isn't asked what it's part of. */
export async function addThing(page: Page, name: string, o: { often?: string; time?: string; category?: string; effort?: boolean } = {}): Promise<void> {
  const c = card(page);
  await c.locator('[name="name"]').fill(name);
  await c.getByRole("button", { name: "Next: how often" }).click();
  if (o.often !== undefined) await c.getByRole("radio", { name: o.often, exact: true }).check();
  if (o.time !== undefined) await c.locator('[name="time"]').fill(o.time);
  if (o.effort !== true) {
    await c.getByRole("button", { name: "Next: what it's part of" }).click();
    if (o.category !== undefined) await partOf(c.locator("form"), o.category);
  }
  await c.getByRole("button", { name: "Add it" }).click();
  await expect(c.getByRole("heading").first()).toHaveText("It's on your list");
}
