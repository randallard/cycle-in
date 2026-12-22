// Story O15: the page lists every place cycle-in reaches the network, and nothing it doesn't.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { KEPT_NETWORK, keptHtml } from "./kept";

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? files(join(dir, d.name)) : [join(dir, d.name)]));
// Anything that could send something off the device.
const REACHES = /\bfetch\(|sendBeacon|new WebSocket|XMLHttpRequest|new EventSource/;

describe("where your things are kept (O15)", () => {
  it("names exactly the files that reach the network, so a new one fails until the page says what it sends", () => {
    const reaching = files("src")
      .filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"))
      .filter((f) => REACHES.test(readFileSync(f, "utf8")))
      .sort();
    expect(reaching).toEqual(KEPT_NETWORK.map((n) => n.file).sort());
  });
  it("says each of them on the page", () => {
    const page = keptHtml("Sun, Dec 20");
    for (const n of KEPT_NETWORK) expect(page).toContain(n.what);
    expect(page).toContain("Where your things are kept");
  });
});
