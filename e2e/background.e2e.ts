// Story M1 (ADR-0031, ADR-0032): a photo behind the app, styled per device, with everything on it
// still readable. Runs in light and dark (the config's two projects).
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { partOf } from "./partof";
import { openMore } from "./more";

const photo = (key: string): string => fileURLToPath(new URL(`../public/backgrounds/${key}.jpg`, import.meta.url));
const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cycle-in.quickstart-seen", "e2e");
  });
});

async function expectNoViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(violations.map((v) => `${v.id}: ${v.help} — ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

/** The text colours a see-through panel may carry over a photo, as `rgb(…)` (ADR-0032). */
const PHOTO_INKS: Record<string, string[]> = {
  dark: ["rgb(241, 243, 245)", "rgb(221, 226, 230)", "rgb(206, 213, 219)", "rgb(255, 200, 151)"],
  light: ["rgb(15, 20, 26)", "rgb(38, 46, 55)", "rgb(50, 59, 70)", "rgb(122, 58, 0)"],
};

/** The running project's theme: by its colour scheme, not its name, so the phone project counts. */
const scheme = (): string => test.info().project.use.colorScheme ?? "light";

/**
 * Axe can't judge text over a photo (it reports it as "incomplete"), so this checks what ADR-0032
 * relies on. Every piece of visible text in the app has a backing that isn't the bare photo: a
 * solid surface (which axe does judge), or a see-through panel with a backdrop filter. And text on
 * a see-through panel is one of the colours the core's arithmetic covers.
 */
async function textNotCovered(page: Page, inks: string[]): Promise<string[]> {
  return page.evaluate((allowed) => {
    const bad: string[] = [];
    const app = document.querySelector("#app");
    if (app === null) return ["no #app"];
    const walk = document.createTreeWalker(app, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n !== null; n = walk.nextNode()) {
      const text = n.textContent?.trim() ?? "";
      const el = n.parentElement;
      if (text === "" || el === null || el.getClientRects().length === 0) continue;
      let backing = "none";
      for (let a: Element | null = el; a !== null && a !== document.body; a = a.parentElement) {
        const cs = getComputedStyle(a);
        // rgb(r, g, b), rgba(r, g, b, a), or color(srgb r g b / a) for a color-mix().
        const bg = cs.backgroundColor;
        const nums = (/\(([^)]*)\)/.exec(bg)?.[1] ?? "").replace("srgb", "").split(/[\s,/]+/).filter(Boolean);
        const alpha = bg === "transparent" || nums.length < 3 ? 0 : Number(nums[3] ?? 1);
        if (alpha >= 0.999) backing = "solid";
        else if (alpha > 0 && cs.backdropFilter !== "none") backing = "panel";
        if (backing !== "none") break;
      }
      const colour = getComputedStyle(el).color;
      if (backing === "none") bad.push(`on the bare photo: ${text.slice(0, 40)}`);
      if (backing === "panel" && !allowed.includes(colour)) bad.push(`${colour} on a panel: ${text.slice(0, 40)}`);
    }
    return bad;
  }, inks);
}

/** A plain photo of one colour, made in the page, for the worst cases: all white, all black. */
async function plainPhoto(page: Page, colour: string): Promise<{ name: string; mimeType: string; buffer: Buffer }> {
  const b64 = await page.evaluate((c) => {
    const canvas = document.createElement("canvas");
    canvas.width = 1600;
    canvas.height = 1000;
    const ctx = canvas.getContext("2d");
    if (ctx === null) return "";
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, 1600, 1000);
    return canvas.toDataURL("image/png").split(",")[1] ?? "";
  }, colour);
  return { name: `${colour}.png`, mimeType: "image/png", buffer: Buffer.from(b64, "base64") };
}

/** The colour the screen shows at a point, read back from a screenshot. */
async function pixelAt(page: Page, x: number, y: number): Promise<[number, number, number]> {
  const png = await page.screenshot({ clip: { x, y, width: 1, height: 1 } });
  return page.evaluate(async (b64) => {
    const img = new Image();
    // A blob, as the app's own photos are: the page's policy has no data: images (ADR-0052).
    img.src = URL.createObjectURL(new Blob([Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0))], { type: "image/png" }));
    await img.decode();
    URL.revokeObjectURL(img.src);
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    const ctx = c.getContext("2d");
    ctx?.drawImage(img, 0, 0);
    const d = ctx?.getImageData(0, 0, 1, 1).data ?? [0, 0, 0];
    return [d[0] ?? 0, d[1] ?? 0, d[2] ?? 0] as [number, number, number];
  }, png.toString("base64"));
}

function contrastOf(a: number[], b: number[]): number {
  const lum = (c: number[]): number => {
    const ch = (v: number): number => {
      const s = v / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * ch(c[0] ?? 0) + 0.7152 * ch(c[1] ?? 0) + 0.0722 * ch(c[2] ?? 0);
  };
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

async function addItem(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: "Add item…" }).click();
  await page.locator('form[data-form="add"] input[name="name"]').fill(name);
  await partOf(page.locator('form[data-form="add"]'), "music");
  await page.locator('form[data-form="add"] button[type="submit"]').click();
  await expect(page.getByRole("link", { name })).toBeVisible();
}

/** The photo is in and its fade is over (story M6). */
async function settled(page: Page): Promise<void> {
  await expect(page.locator("#bg .slide")).toHaveCount(1);
  await expect(page.locator("#bg .slide")).toHaveCSS("opacity", "1");
}

async function upload(page: Page, key: string): Promise<void> {
  await openMore(page);
  await page.getByRole("button", { name: "Background…" }).click();
  const dialog = page.getByRole("dialog", { name: "Background" });
  await expect(dialog).toBeVisible();
  await dialog.locator('input[data-bg="upload"]').setInputFiles(photo(key));
  await expect(dialog.getByRole("heading", { name: "Where's the subject?" })).toBeVisible();
}

test("a photo behind the board, frosted: text stays backed, axe is clean, peek shows the photo", async ({ page }) => {
  await page.goto("./");
  await addItem(page, "Scales");
  await openMore(page);
  await expect(page.getByRole("button", { name: "Peek at the photo" })).toBeHidden();
  await upload(page, "animal-2"); // a golden dog on a near-white ground: the hard case for dark text… and light
  const dialog = page.getByRole("dialog", { name: "Background" });
  await expectNoViolations(page); // the dialog, with the subject picker open

  // Tap the subject: the dog's head, up and to the left.
  const pick = dialog.locator('[data-bg="pick"] img');
  const box = await pick.boundingBox();
  if (box === null) throw new Error("no picker");
  await pick.click({ position: { x: box.width * 0.3, y: box.height * 0.3 } });
  await expect(dialog.locator('[data-bg="pick"]')).toHaveAttribute("aria-label", /30% across, 30% down/);
  // and nudge it with the keyboard
  await dialog.locator('[data-bg="pick"]').press("ArrowRight");
  await expect(dialog.locator('[data-bg="pick"]')).toHaveAttribute("aria-label", /35% across, 30% down/);
  await dialog.getByRole("button", { name: "Done" }).click();
  await dialog.getByRole("button", { name: "Close" }).click();

  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-bg", "frost");
  await settled(page);
  expect(await textNotCovered(page, PHOTO_INKS[scheme()] ?? [])).toEqual([]);
  await expectNoViolations(page);

  await openMore(page);
  await page.getByRole("button", { name: "Peek at the photo" }).click();
  await expect(html).toHaveClass(/peek/);
  await expect(page.locator("#app")).toHaveCSS("opacity", "0");
  await page.mouse.click(10, 10);
  await expect(html).not.toHaveClass(/peek/);

  // Kept across a reload, on this device.
  await page.reload();
  await expect(html).toHaveAttribute("data-bg", "frost");
});

test("the window style, and the history view over a photo", async ({ page }) => {
  await page.goto("./");
  await addItem(page, "Scales");
  await upload(page, "landscape-2");
  const dialog = page.getByRole("dialog", { name: "Background" });
  await dialog.getByRole("button", { name: "Done" }).click();
  await dialog.getByRole("radio", { name: /Window/ }).check();
  await dialog.getByRole("button", { name: "Close" }).click();
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-bg", "window");
  await settled(page);
  expect(await textNotCovered(page, PHOTO_INKS[scheme()] ?? [])).toEqual([]);
  await expectNoViolations(page);

  await openMore(page);
  await page.getByRole("button", { name: "Background…" }).click();
  await dialog.getByRole("radio", { name: /Frosted panels/ }).check();
  await dialog.getByRole("button", { name: "Close" }).click();
  await page.getByRole("link", { name: "History" }).click();
  await expect(page).toHaveURL(/#history/);
  expect(await textNotCovered(page, PHOTO_INKS[scheme()] ?? [])).toEqual([]);
  await expectNoViolations(page);
});

test("links: a page link is turned away, an image link is kept as a copy; photos can be removed", async ({ page, baseURL }) => {
  await page.goto("./");
  await openMore(page);
  await page.getByRole("button", { name: "Background…" }).click();
  const dialog = page.getByRole("dialog", { name: "Background" });
  const url = dialog.getByRole("textbox", { name: /paste a link/ });

  await url.fill("https://www.instagram.com/p/abc123/");
  await dialog.getByRole("button", { name: "Add from link" }).click();
  await expect(dialog.getByRole("status")).toContainText("Save the photo from the app, then upload it here");
  await expect(page.locator("html")).not.toHaveAttribute("data-bg", /.*/);

  await url.fill(`${baseURL ?? ""}backgrounds/garden-1.jpg`);
  await dialog.getByRole("button", { name: "Add from link" }).click();
  await expect(dialog.getByRole("heading", { name: "Where's the subject?" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-bg", "frost");
  await expect(dialog.getByText(/From 127\.0\.0\.1/)).toBeVisible();
  await expect(dialog.getByText("Shown from its link")).toHaveCount(0); // a copy, not a link

  await dialog.getByRole("button", { name: /^Remove the photo/ }).click();
  await expect(dialog.getByRole("status")).toHaveText("Removed.");
  await expect(page.locator("html")).not.toHaveAttribute("data-bg", /.*/);
  await expect(dialog.getByRole("heading", { name: "Your photos" })).toHaveCount(0);
});

test("style None hides the photo on this device without removing it", async ({ page }) => {
  await page.goto("./");
  await upload(page, "sky-3");
  const dialog = page.getByRole("dialog", { name: "Background" });
  await dialog.getByRole("button", { name: "Done" }).click();
  await dialog.getByRole("radio", { name: /None/ }).check();
  await expect(page.locator("html")).not.toHaveAttribute("data-bg", /.*/);
  await expect(dialog.getByRole("heading", { name: "Your photos" })).toBeVisible();
});

// ADR-0032, measured on the screen rather than worked out: the hardest photo for each theme (all
// white behind dark-theme text, all black behind light-theme text), and every text colour against
// what a panel actually shows over it.
test("over the hardest photo, a panel's real pixels hold AA for every text colour", async ({ page }) => {
  const theme = scheme();
  await page.goto("./");
  await addItem(page, "Scales");
  await openMore(page);
  await page.getByRole("button", { name: "Background…" }).click();
  const dialog = page.getByRole("dialog", { name: "Background" });
  await dialog.locator('input[data-bg="upload"]').setInputFiles(await plainPhoto(page, theme === "dark" ? "#ffffff" : "#000000"));
  await expect(dialog.getByRole("heading", { name: "Where's the subject?" })).toBeVisible();
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-bg", "frost");
  await settled(page);
  // The board's cards (K1, O8) can push it below the fold; read it where it's on screen.
  await page.locator("section.balance").scrollIntoViewIfNeeded();
  const box = await page.locator("section.balance").boundingBox();
  if (box === null) throw new Error("no balance panel");
  const px = await pixelAt(page, Math.round(box.x + 8), Math.round(box.y + box.height / 2));
  for (const ink of PHOTO_INKS[theme] ?? []) {
    const rgb = (/\d+, \d+, \d+/.exec(ink)?.[0] ?? "").split(", ").map(Number);
    expect(contrastOf(rgb, px), `${ink} over ${px.join(",")}`).toBeGreaterThanOrEqual(4.5);
  }
});

// Story M2: a new photo when the app opens and when the day changes, the same one while it's used,
// never the last one twice running, and another on request.
test("a different photo on each open and each new day, the same one while moving around", async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 13, 21, 0) });
  await page.goto("./");
  await addItem(page, "Scales");
  const dialog = page.getByRole("dialog", { name: "Background" });
  const shownSrc = (): Promise<string | null> => page.locator("#bg .slide:last-child .img").getAttribute("src");
  /** What the device recorded as shown last. */
  const stored = (): Promise<{ id: string; day: string }> =>
    page.evaluate(() => {
      const m = /"id":"([^"]*)","day":"([^"]*)"/.exec(localStorage.getItem("cycle-in.backdrop-shown") ?? "");
      return { id: m?.[1] ?? "", day: m?.[2] ?? "" };
    });
  await openMore(page);
  await expect(page.getByRole("button", { name: "Next photo" })).toBeHidden();
  for (const key of ["landscape-2", "sky-3", "garden-1"]) {
    await upload(page, key);
    await dialog.getByRole("button", { name: "Done" }).click();
    await dialog.getByRole("button", { name: "Close" }).click();
  }
  await openMore(page);
  await expect(page.getByRole("button", { name: "Next photo" })).toBeVisible();

  // Each open shows another, never the one before.
  const seen = new Set<string>();
  for (let i = 0; i < 4; i++) {
    const was = (await stored()).id;
    await page.reload();
    await settled(page);
    const now = (await stored()).id;
    expect(now).not.toBe("");
    expect(now).not.toBe(was);
    seen.add(now);
  }
  expect(seen.size).toBeGreaterThan(1);

  // Moving around inside the app keeps it.
  let before = await shownSrc();
  await page.getByRole("link", { name: "History" }).click();
  await page.getByRole("link", { name: "cycle-in" }).click();
  await page.getByRole("link", { name: "Scales" }).click();
  expect(await shownSrc()).toBe(before);

  // Next photo shows another.
  await page.goto("./#");
  before = await shownSrc();
  await openMore(page);
  await page.getByRole("button", { name: "Next photo" }).click();
  await expect.poll(shownSrc).not.toBe(before);

  // Past midnight, an open app moves on by itself.
  before = await shownSrc();
  await page.clock.fastForward("03:01:00");
  await expect.poll(shownSrc).not.toBe(before);
  expect((await stored()).day).toBe("2026-12-14");
});

// Ryan's phone run (2026-12-17): after setting a subject on his phone, the dialog's title sat
// against the top with no padding, and Close scrolled away. The head stays at the top, padded.
test("at phone size, the dialog's title and Close stay at the top, padded, as it scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto("./");
  await upload(page, "sky-3");
  const dialog = page.getByRole("dialog", { name: "Background" });
  await dialog.getByRole("button", { name: "Done" }).click();
  await dialog.evaluate((d) => {
    d.scrollTop = d.scrollHeight;
  });
  const close = dialog.getByRole("button", { name: "Close" });
  await expect(close).toBeInViewport();
  const [d, h] = await Promise.all([dialog.boundingBox(), dialog.getByRole("heading", { name: "Background" }).boundingBox()]);
  if (d === null || h === null) throw new Error("no dialog");
  expect(h.y - d.y).toBeGreaterThanOrEqual(16);
});

// Ryan's phone run (2026-12-17): pulling past the top or the bottom of the page does what Peek does.
test.describe("pull past either end to peek", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  /** A one-finger drag from y0 to y1, as touch events, at the middle of the screen. */
  async function pull(page: Page, y0: number, y1: number): Promise<void> {
    await page.evaluate(
      ({ a, b }) => {
        const at = (y: number): Touch => new Touch({ identifier: 1, target: document.body, clientX: 195, clientY: y });
        document.dispatchEvent(new TouchEvent("touchstart", { touches: [at(a)], bubbles: true }));
        const step = b >= a ? 10 : -10;
        for (let y = a; step > 0 ? y <= b : y >= b; y += step) document.dispatchEvent(new TouchEvent("touchmove", { touches: [at(y)], bubbles: true }));
        document.dispatchEvent(new TouchEvent("touchend", { touches: [], bubbles: true }));
      },
      { a: y0, b: y1 }
    );
  }

  test("a long pull peeks, a short one doesn't, and a tap ends it", async ({ page }) => {
    await page.goto("./");
    await upload(page, "sky-3");
    const dialog = page.getByRole("dialog", { name: "Background" });
    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(dialog).toBeHidden();
    const html = page.locator("html");
    await pull(page, 200, 240);
    await expect(html).not.toHaveClass(/peek/);
    await pull(page, 200, 300);
    await expect(html).toHaveClass(/peek/);
    await page.mouse.click(195, 400);
    await expect(html).not.toHaveClass(/peek/);

    // At the bottom, a pull up does the same; in the middle of the page, neither does.
    for (let i = 0; i < 6; i++) await addItemQuick(page, `Chore ${String(i)}`);
    await page.evaluate(() => {
      window.scrollTo(0, document.documentElement.scrollHeight / 2);
    });
    await pull(page, 600, 450);
    await pull(page, 300, 450);
    await expect(html).not.toHaveClass(/peek/);
    await page.evaluate(() => {
      window.scrollTo(0, document.documentElement.scrollHeight);
    });
    await pull(page, 600, 560);
    await expect(html).not.toHaveClass(/peek/);
    await pull(page, 600, 500);
    await expect(html).toHaveClass(/peek/);
  });
});

async function addItemQuick(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: "Add item…" }).click();
  const form = page.locator('form[data-form="add"]');
  await form.locator('input[name="name"]').fill(name);
  await partOf(form, "home");
  await form.locator('button[type="submit"]').click();
  await expect(page.getByRole("link", { name })).toBeVisible();
}

// Story M6 (UAT finding 32): a bright white screen on coming back, while the photo switched.
test("opening shows the ground, then the list, and the photo fades in without moving anything", async ({ page }) => {
  await page.goto("./");
  await addItem(page, "Scales");
  const dialog = page.getByRole("dialog", { name: "Background" });
  for (const key of ["landscape-2", "garden-1"]) {
    await upload(page, key);
    await dialog.getByRole("button", { name: "Done" }).click();
    await dialog.getByRole("button", { name: "Close" }).click();
  }
  await settled(page);

  // Hold the photos back: the board is there without them, laid out as it will be with one.
  await page.addInitScript(() => {
    const real: unknown = Reflect.get(IDBObjectStore.prototype, "getAll");
    if (typeof real !== "function") throw new Error("no getAll");
    const held = function (this: IDBObjectStore, ...args: unknown[]): unknown {
      const r: unknown = Reflect.apply(real, this, args);
      if (!(r instanceof IDBRequest)) throw new Error("not a request");
      if (this.name !== "photos") return r;
      let done: ((e: Event) => void) | null = null;
      Object.defineProperty(r, "onsuccess", { set: (f: (e: Event) => void) => { done = f; } });
      r.addEventListener("success", (e) => {
        document.addEventListener("let-photos-in", () => done?.(e), { once: true });
      });
      return r;
    };
    Object.defineProperty(IDBObjectStore.prototype, "getAll", { value: held });
  });
  await page.reload();
  const item = page.locator("li.item", { hasText: "Scales" });
  await expect(item).toBeVisible();
  await expect(page.locator("#bg .slide")).toHaveCount(0);
  await openMore(page);
  await expect(page.getByRole("button", { name: "Next photo" })).toBeVisible();
  await expectNoViolations(page);
  const was = await item.boundingBox();
  await page.evaluate(() => document.dispatchEvent(new Event("let-photos-in")));
  await settled(page);
  expect(await item.boundingBox()).toEqual(was);

  // With every file held up, the page is already the ground's colour, not white.
  const bare = await page.context().newPage();
  await bare.route(/\.(js|css|ts)(\?|$)/, (r) => r.abort());
  await bare.goto("./");
  await expect(bare.locator("html")).toHaveCSS("background-color", test.info().project.name === "dark" ? "rgb(20, 24, 29)" : "rgb(238, 240, 242)");

  // Changing it keeps the old photo until the new one is in: never an empty layer.
  await page.evaluate(() => {
    const bg = document.querySelector("#bg");
    if (bg === null) throw new Error("no layer");
    new MutationObserver(() => {
      if (bg.children.length === 0) document.title = "gap";
    }).observe(bg, { childList: true });
  });
  const src = await page.locator("#bg .slide .img").getAttribute("src");
  await openMore(page);
  await page.getByRole("button", { name: "Next photo" }).click();
  await expect(page.locator("#bg .slide:last-child .img")).not.toHaveAttribute("src", src ?? "");
  await settled(page);
  await expect(page).toHaveTitle("cycle-in");
});

// Ryan, 2026-12-18, after trying M6: the fade is a choice, and so is one photo a day.
test("one photo a day, and no fade, when chosen; both are kept on this device", async ({ page }) => {
  test.slow(); // many opens and fades, one after another
  await page.clock.install({ time: new Date(2026, 11, 18, 12, 0) });
  await page.goto("./");
  await addItem(page, "Scales");
  const dialog = page.getByRole("dialog", { name: "Background" });
  for (const key of ["landscape-2", "garden-1"]) {
    await upload(page, key);
    await dialog.getByRole("button", { name: "Done" }).click();
    await dialog.getByRole("button", { name: "Close" }).click();
  }
  const shownId = (): Promise<string> =>
    page.evaluate(() => /"id":"([^"]*)"/.exec(localStorage.getItem("cycle-in.backdrop-shown") ?? "")?.[1] ?? "");
  await openMore(page);
  await page.getByRole("button", { name: "Background…" }).click();
  await expect(dialog.getByRole("radio", { name: "Each time I open cycle-in" })).toBeChecked();
  await expect(dialog.getByRole("checkbox", { name: "Fade photos in" })).toBeChecked();
  await dialog.getByRole("radio", { name: "Once a day" }).check();
  await dialog.getByRole("checkbox", { name: "Fade photos in" }).uncheck();
  await expectNoViolations(page);
  await dialog.getByRole("button", { name: "Close" }).click();

  const today = await shownId();
  for (let i = 0; i < 3; i++) {
    await page.reload();
    await settled(page);
    expect(await shownId()).toBe(today);
  }
  // No fade: every animation the photo layer runs has no length, with motion allowed. Only here, so
  // the photos above don't fade in while the test waits on them.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.evaluate(() => {
    const lengths: unknown[] = [];
    Reflect.set(window, "fades", lengths);
    const proto: unknown = Reflect.get(Element.prototype, "animate");
    if (typeof proto !== "function") throw new Error("no animate");
    Object.defineProperty(Element.prototype, "animate", {
      value: function (this: Element, ...args: unknown[]): unknown {
        const how = args[1];
        lengths.push(typeof how === "object" && how !== null ? Reflect.get(how, "duration") : how);
        return Reflect.apply(proto, this, args);
      },
    });
  });
  // Next photo still changes it, and that one is then today's.
  await openMore(page);
  await page.getByRole("button", { name: "Next photo" }).click();
  await settled(page);
  await expect.poll(() => page.evaluate((): unknown => Reflect.get(window, "fades"))).toEqual([0]);
  // Turned back on, the next one fades; asking the device for less motion stops that too.
  const fadeChoice = dialog.getByRole("checkbox", { name: "Fade photos in" });
  const setFade = async (on: boolean): Promise<void> => {
    await openMore(page);
    await page.getByRole("button", { name: "Background…" }).click();
    await fadeChoice.setChecked(on);
    await dialog.getByRole("button", { name: "Close" }).click();
  };
  const fades = (): Promise<unknown> => page.evaluate((): unknown => Reflect.get(window, "fades"));
  await setFade(true);
  await openMore(page);
  await page.getByRole("button", { name: "Next photo" }).click();
  await expect.poll(fades).toEqual([0, 500]);
  await settled(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openMore(page);
  await page.getByRole("button", { name: "Next photo" }).click();
  await expect.poll(fades).toEqual([0, 500, 0]);
  await settled(page);
  await setFade(false);
  const next = await shownId();
  expect(next).not.toBe(today);
  await page.reload();
  await settled(page);
  expect(await shownId()).toBe(next);

  await openMore(page);
  await page.getByRole("button", { name: "Background…" }).click();
  await expect(dialog.getByRole("radio", { name: "Once a day" })).toBeChecked();
  await expect(dialog.getByRole("checkbox", { name: "Fade photos in" })).not.toBeChecked();
  await dialog.getByRole("button", { name: "Close" }).click();
  // Tomorrow brings another.
  await page.clock.setSystemTime(new Date(2026, 11, 19, 9, 0));
  await page.reload();
  await settled(page);
  expect(await shownId()).not.toBe(next);
});

test("a tap or key straight after Peek ends it, however busy the page is", async ({ page }) => {
  await page.goto("./");
  await openMore(page);
  await page.getByRole("button", { name: "Background…" }).click();
  const dialog = page.locator("dialog.bgd");
  await dialog.locator('input[data-bg="upload"]').setInputFiles("public/backgrounds/animal-3.jpg");
  await dialog.getByRole("button", { name: "Done" }).click();
  await dialog.getByRole("button", { name: "Close" }).click();
  const left = await page.evaluate(() => {
    const html = document.documentElement;
    const open = () => {
      document.querySelector<HTMLElement>('[data-action="peek"]')?.click();
      return html.classList.contains("peek");
    };
    const opened = open();
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    const afterKey = html.classList.contains("peek");
    open();
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    return { opened, afterKey, afterTap: html.classList.contains("peek") };
  });
  expect(left).toEqual({ opened: true, afterKey: false, afterTap: false });

  // Opened from the keyboard, the key that opened it doesn't end it.
  for (const key of ["Enter", "Space"]) {
    await openMore(page);
    await page.getByRole("button", { name: "Peek at the photo" }).press(key);
    await expect(page.locator("#app")).toHaveCSS("opacity", "0");
    await expect(page.locator("html")).toHaveClass(/peek/);
    await page.keyboard.press("Escape");
    await expect(page.locator("html")).not.toHaveClass(/peek/);
  }
});

test("More opens in front of the page over a photo, stays open through a redraw, and closes on Escape or a tap elsewhere", async ({ page }) => {
  await page.goto("./");
  await addItem(page, "Scales");
  await upload(page, "sky-1");
  const dialog = page.getByRole("dialog", { name: "Background" });
  await dialog.getByRole("button", { name: "Done" }).click();
  await dialog.getByRole("button", { name: "Close" }).click();
  await settled(page);
  const more = page.locator("details.more-menu");
  await openMore(page);
  await expectNoViolations(page);
  // Every one of them can be tapped: nothing on the page is in front.
  const hidden = await more.locator(".more-list :is(a, button)").evaluateAll((all) =>
    all.filter((b) => b.getClientRects().length > 0).filter((b) => {
      const r = b.getBoundingClientRect();
      const at = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return at !== null && !b.contains(at);
    }).map((b) => b.textContent)
  );
  expect(hidden).toEqual([]);
  await more.locator("summary").press("Escape");
  await expect(more).not.toHaveAttribute("open");
  await openMore(page);
  await page.mouse.click(12, 400); // the page's own edge, clear of the menu
  await expect(more).not.toHaveAttribute("open");
});

test("a category's page over a photo: every word is backed, folded and with each form open", async ({ page }) => {
  await page.goto("./");
  await addItem(page, "Scales");
  await upload(page, "animal-2");
  const dialog = page.getByRole("dialog", { name: "Background" });
  await dialog.getByRole("button", { name: "Done" }).click();
  await dialog.getByRole("button", { name: "Close" }).click();
  await settled(page);
  await page.locator(".group h3").getByRole("link").first().click();
  await expect(page.locator(".category h2")).toBeVisible();
  for (const open of [undefined, "Name and place…", "Hand over this list…", "Log time…"]) {
    if (open !== undefined) await page.getByRole("button", { name: open }).click();
    expect(await textNotCovered(page, PHOTO_INKS[scheme()] ?? [])).toEqual([]);
    await expectNoViolations(page);
    if (open !== undefined) await page.locator(".opened").getByRole("button", { name: /^(Cancel|Close)$/ }).click();
  }
});
