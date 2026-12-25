/// <reference types="node" />
// Story W9: takes the pictures on the about page (public/about/) from the built app, so they can be
// taken again when the look changes. Everything in them is made up here; nobody's own log is used.
// Run `pnpm about-pictures`, look at what changed, and commit it.
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import type { Browser } from "@playwright/test";
import { preview } from "vite";

const OUT = "public/about";
const NOW = new Date("2026-05-13T08:20:00");
const day = (back: number, time: string): string => {
  const d = new Date(`2026-05-13T${time}:00`);
  d.setDate(d.getDate() - back);
  return d.toISOString();
};

interface Sample {
  readonly name: string;
  readonly category: string;
  readonly cadence: object;
  /** Days ago it was done, and for how many minutes. */
  readonly done: readonly (readonly [number, number])[];
}
const daily = { kind: "daily" };
const weekly = { kind: "weekly" };
const SAMPLES: readonly Sample[] = [
  { name: "Cello: the second verse", category: "Music", cadence: daily, done: [[1, 20], [2, 15], [4, 25], [6, 20]] },
  { name: "Stretch for five minutes", category: "Moving", cadence: daily, done: [[0, 5], [1, 5], [2, 5], [3, 5], [5, 5]] },
  { name: "Read a few pages", category: "Reading", cadence: daily, done: [[0, 15], [1, 10], [3, 20]] },
  { name: "Sketch something nearby", category: "Drawing", cadence: weekly, done: [[8, 30]] },
  { name: "Spanish: talk for ten minutes", category: "Languages", cadence: weekly, done: [[9, 10]] },
  { name: "Water the garden", category: "Home", cadence: weekly, done: [[7, 15]] },
];

const events = SAMPLES.flatMap((s, i) => {
  const id = `sample-${String(i)}`;
  return [
    { id: `${id}-added`, at: day(20, `09:0${String(i)}`), v: 1, kind: "item-added", item: { id, name: s.name, category: s.category, cadence: s.cadence } },
    ...s.done.flatMap(([back, minutes]) => [
      { id: `${id}-done-${String(back)}`, at: day(back, "07:40"), v: 1, kind: "item-done", itemId: id },
      { id: `${id}-time-${String(back)}`, at: day(back, "07:41"), v: 1, kind: "time-logged", entryId: `${id}-e${String(back)}`, category: s.category, itemId: id, minutes, via: "done" },
    ]),
  ];
});
const json = (name: string, body: object) => ({ name, mimeType: "application/json", buffer: Buffer.from(JSON.stringify(body)) });
const at = day(0, "08:00");
const DATA = json("cycle-in-backup.json", { format: "cycle-in-events", bundleVersion: 1, exportedAt: at, events });
// Dock Lake, by Matt Bango on StockSnap, CC0 (docs/example-backgrounds.md).
const PHOTO = json("cycle-in-photos.json", {
  format: "cycle-in-photos", photosVersion: 1, exportedAt: at,
  photos: [{ id: "p1", addedAt: at, width: 2000, height: 1500, subject: { x: 0.5, y: 0.5 }, jpeg: readFileSync("public/backgrounds/landscape-4.jpg").toString("base64") }],
});

async function board(browser: Browser, url: string, colorScheme: "light" | "dark"): Promise<Buffer> {
  const context = await browser.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, colorScheme, reducedMotion: "reduce", locale: "en-US" });
  const page = await context.newPage();
  await page.clock.setFixedTime(NOW);
  await page.goto(url);
  await page.locator(".qs-card").getByLabel("Import my backup").setInputFiles([DATA, PHOTO]);
  await page.locator("dialog.bgd").getByRole("button", { name: "Close" }).last().click();
  await page.getByRole("button", { name: "Put this away" }).click();
  await page.reload();
  await page.getByRole("link", { name: "Water the garden" }).waitFor();
  await page.waitForLoadState("networkidle");
  const shot = await page.screenshot({ path: `${OUT}/board-${colorScheme}.jpg`, type: "jpeg", quality: 82 });
  await context.close();
  return shot;
}

/** What a chat app shows for a link to the page: 1200 by 630. */
async function linkPicture(browser: Browser, shot: Buffer): Promise<void> {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(`<style>
    body { margin: 0; height: 630px; overflow: hidden; display: flex; gap: 70px; padding: 0 80px; box-sizing: border-box;
      background: #14181d; color: #e8ebee; font-family: system-ui, sans-serif; }
    div { flex: 1; align-self: center; }
    p { margin: 0 0 24px; font-size: 34px; font-weight: 700; color: #9aa4ae; }
    h1 { margin: 0; font-size: 66px; line-height: 1.12; letter-spacing: -0.02em; text-wrap: balance; }
    img { width: 360px; margin-top: 60px; align-self: flex-start; border-radius: 32px; border: 8px solid #2b333d; }
  </style><div><p>cycle-in</p><h1>More of what matters, doing it all, one bit at a time</h1></div>
  <img alt="" src="data:image/jpeg;base64,${shot.toString("base64")}">`);
  await page.locator("img").evaluate((img: HTMLImageElement) => img.decode());
  await page.screenshot({ path: `${OUT}/link.jpg`, type: "jpeg", quality: 85 });
}

const server = await preview({ preview: { port: 4319, strictPort: true, host: "127.0.0.1" } });
const browser = await chromium.launch();
try {
  const url = "http://127.0.0.1:4319/cycle-in/";
  await board(browser, url, "light");
  await linkPicture(browser, await board(browser, url, "dark"));
} finally {
  await browser.close();
  await server.close();
}
