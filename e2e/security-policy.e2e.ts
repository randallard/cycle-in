// ADR-0052: the built page only runs cycle-in's own scripts. The rest of the suite runs under the
// policy too, since it runs against the build.
import { expect, test } from "@playwright/test";

declare global {
  interface Window {
    ran: string[];
    blocked: string[];
  }
}

test("scripts that aren't cycle-in's own don't run, and opening it breaks none of the rules", async ({ page }) => {
  await page.addInitScript(() => {
    window.ran = [];
    window.blocked = [];
    document.addEventListener("securitypolicyviolation", (e) => {
      window.blocked.push(e.effectiveDirective);
    });
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
  });
  let asked = 0;
  await page.route("https://elsewhere.example/**", (route) => {
    asked++;
    return route.fulfill({ contentType: "text/javascript", body: 'window.ran.push("elsewhere")' });
  });
  await page.goto("./");
  await expect(page.getByRole("button", { name: "Add item…" })).toBeVisible();
  expect(await page.evaluate(() => window.blocked)).toEqual([]);

  await page.evaluate(() => {
    const div = document.createElement("div");
    div.innerHTML = `<img src="./nothing-here.png" onerror="window.ran.push('handler')">`;
    const inline = document.createElement("script");
    inline.textContent = 'window.ran.push("inline")';
    const far = document.createElement("script");
    far.src = "https://elsewhere.example/x.js";
    document.body.append(div, inline, far);
  });
  await expect.poll(() => page.evaluate(() => [...window.blocked].sort())).toEqual(["script-src-attr", "script-src-elem", "script-src-elem"]);
  expect(await page.evaluate(() => window.ran)).toEqual([]);
  expect(asked).toBe(0);
});

test("the backup help page runs no scripts at all, and still looks right", async ({ page }) => {
  await page.goto("./backup-help.html");
  const policy = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
  expect(policy).toContain("default-src 'none'");
  expect(policy).not.toContain("script-src");
  // Its own styles still apply.
  expect(await page.locator("body").evaluate((b) => getComputedStyle(b).marginTop)).toBe("0px");
});
