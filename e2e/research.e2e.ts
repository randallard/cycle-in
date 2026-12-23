// ADR-0068: researching an effort. The short quick start, and the link to where the research ended up.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { openMore } from "./more";
import { nameAndPlace } from "./arrange";
import { partOf } from "./partof";

async function noViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

async function effort(page: Page, name: string): Promise<void> {
  await page.goto("./#");
  await page.getByRole("button", { name: "Add item…" }).click();
  await page.locator('form[data-form="add"] input[name="name"]').fill(`${name} stretch`);
  await partOf(page.locator('form[data-form="add"]'), name);
  await page.locator('form[data-form="add"] button[type="submit"]').click();
  await expect(page.getByRole("link", { name: `${name} stretch` })).toBeVisible();
  await page.goto(`./#focus/${encodeURIComponent(name)}`);
  const form = await nameAndPlace(page);
  await form.getByRole("radio", { name: "An effort I work on" }).check();
  await form.getByRole("button", { name: "Save" }).click();
  await expect(page.locator(".category .chip")).toHaveText("effort");
}

test("What next? offers it once there's an effort; the address is kept, shown on the effort, and taken off", async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem("cycle-in.quickstart-seen", "x"); });
  await page.goto("./");
  await expect(page.locator(".what-next").getByText("Research an effort")).toHaveCount(0);
  await effort(page, "Limber");
  await effort(page, "Balance");
  await page.goto("./#");
  await openMore(page);
  await page.locator(".top nav").getByRole("button", { name: "What next?" }).click();
  await page.getByRole("button", { name: "Start: Research an effort" }).click();

  // The first without research, on its own page, with the other a tap away.
  await expect(page).toHaveURL(/#focus\/Balance$/);
  await expect(page.getByRole("heading", { name: "Research Balance" })).toBeInViewport();
  await expect(page.getByRole("link", { name: "Open the walkthrough" })).toHaveAttribute("href", "https://github.com/randallard/research-kit/blob/main/docs/walkthrough.md");
  await noViolations(page);
  await page.getByRole("button", { name: "Limber" }).click();
  await expect(page.getByRole("heading", { name: "Research Limber" })).toBeVisible();

  const address = page.getByLabel("Where is your research?");
  await address.fill("not an address");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("alert")).toContainText("isn't a web address");
  await address.fill("me.github.io/research-limber/");
  await page.getByRole("button", { name: "Save" }).click();
  const link = page.locator(".category header").getByRole("link", { name: "me.github.io/research-limber" });
  await expect(link).toHaveAttribute("href", "https://me.github.io/research-limber/");
  await noViolations(page);

  await page.reload();
  await expect(link).toBeVisible();
  await page.getByRole("button", { name: "Its research…" }).click();
  await address.fill("");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(link).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Research it…" })).toBeVisible();
});
