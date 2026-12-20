// Story M3: the example backgrounds, and reading Openverse's search results.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { isWebLink } from "./checkin";
import { EXAMPLES, MAX_QUERY, OPENVERSE_API, SHARP_SIDE, exampleByKey, hitOf, isSoft, parseHits, searchUrl } from "./photosearch";
import type { Credit } from "./photosearch";

const creditLinks = (c: Credit): (string | undefined)[] => [c.pageUrl, c.byUrl, c.siteUrl, c.licenceUrl];

describe("the examples", () => {
  it("each has its photo and a small copy in public/backgrounds, and a unique key", () => {
    expect(new Set(EXAMPLES.map((e) => e.key)).size).toBe(EXAMPLES.length);
    for (const e of EXAMPLES) {
      expect(existsSync(`public/backgrounds/${e.key}.jpg`), e.key).toBe(true);
      expect(existsSync(`public/backgrounds/thumbs/${e.key}.jpg`), e.key).toBe(true);
      expect(exampleByKey(e.key)).toBe(e);
    }
  });

  it("each is credited as docs/example-backgrounds.md records it, with web addresses only", () => {
    const doc = readFileSync("docs/example-backgrounds.md", "utf8");
    for (const e of EXAMPLES) {
      const row = doc.split("\n").find((l) => l.startsWith(`| ${e.key} |`));
      expect(row, e.key).toBeDefined();
      expect(row).toContain(e.credit.by ?? "");
      expect(row).toContain(e.credit.pageUrl);
      expect(row).toContain(e.credit.licence);
      for (const u of creditLinks(e.credit)) if (u !== undefined) expect(isWebLink(u), u).toBe(true);
      expect(e.alt.trim()).not.toBe("");
      expect(e.subject.x).toBeGreaterThanOrEqual(0);
      expect(e.subject.y).toBeLessThanOrEqual(1);
    }
  });
});

describe("searching Openverse", () => {
  it("asks only for CC0 and public-domain photos, and nothing for an empty or long query", () => {
    const u = searchUrl("  sunrise over water ");
    expect(u).toBeDefined();
    const url = new URL(u ?? "");
    expect(`${url.origin}${url.pathname}`).toBe(OPENVERSE_API);
    expect(url.searchParams.get("q")).toBe("sunrise over water");
    expect(url.searchParams.get("license")).toBe("cc0,pdm");
    expect(searchUrl("   ")).toBeUndefined();
    expect(searchUrl("x".repeat(MAX_QUERY + 1))).toBeUndefined();
  });

  const result = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
    id: "a1",
    title: "Sunrise at Ramp 25",
    url: "https://live.staticflickr.com/1/2_b.jpg",
    thumbnail: "https://api.openverse.org/v1/images/a1/thumb/",
    foreign_landing_url: "https://www.flickr.com/photos/x/2",
    creator: "CapeHatterasNPS",
    creator_url: "https://www.flickr.com/photos/x",
    license: "pdm",
    license_version: "1.0",
    license_url: "https://creativecommons.org/publicdomain/mark/1.0/",
    source: "flickr",
    width: 1024,
    height: 678,
    ...over,
  });

  it("reads a result into a photo and its credit", () => {
    expect(hitOf(result())).toEqual({
      id: "a1",
      url: "https://live.staticflickr.com/1/2_b.jpg",
      thumbnail: "https://api.openverse.org/v1/images/a1/thumb/",
      width: 1024,
      height: 678,
      credit: {
        title: "Sunrise at Ramp 25",
        by: "CapeHatterasNPS",
        byUrl: "https://www.flickr.com/photos/x",
        pageUrl: "https://www.flickr.com/photos/x/2",
        site: "Flickr",
        siteUrl: "https://www.flickr.com",
        licence: "Public Domain Mark 1.0",
        licenceUrl: "https://creativecommons.org/publicdomain/mark/1.0/",
      },
    });
  });

  it("skips a result it can't use: no image, no page, no size, or a licence not asked for", () => {
    for (const bad of [
      { url: undefined },
      { url: "javascript:alert(1)" },
      { foreign_landing_url: "ftp://x" },
      { width: 0 },
      { height: "678" },
      { license: "by-nc" },
      { id: 7 },
    ]) {
      expect(hitOf(result(bad)), JSON.stringify(bad)).toBeUndefined();
    }
    expect(parseHits(null)).toEqual([]);
    expect(parseHits({ results: "no" })).toEqual([]);
  });

  it("whatever comes back: every link it keeps is a web address, nothing repeats, and sharp photos come first", async () => {
    const anyValue = fc.oneof(fc.string(), fc.integer({ min: -5, max: 6000 }), fc.constant(null), fc.constant(undefined));
    const link = fc.oneof(fc.webUrl(), fc.constantFrom("javascript:alert(1)", "data:x", "", "  "), anyValue);
    const raw = fc.record({
      id: fc.oneof(fc.constantFrom("a", "b", "c", "d"), anyValue),
      url: link,
      thumbnail: link,
      foreign_landing_url: link,
      creator_url: link,
      license_url: link,
      creator: anyValue,
      title: anyValue,
      license: fc.oneof(fc.constantFrom("cc0", "pdm", "by"), anyValue),
      source: fc.oneof(fc.constantFrom("flickr", "stocksnap", "elsewhere"), anyValue),
      width: fc.oneof(fc.integer({ min: 1, max: 6000 }), anyValue),
      height: fc.oneof(fc.integer({ min: 1, max: 6000 }), anyValue),
    });
    await fc.assert(
      fc.property(fc.array(raw, { maxLength: 12 }), (results) => {
        const hits = parseHits({ results });
        expect(new Set(hits.map((h) => h.id)).size).toBe(hits.length);
        for (const h of hits) {
          expect(isWebLink(h.url) && isWebLink(h.thumbnail)).toBe(true);
          for (const u of creditLinks(h.credit)) if (u !== undefined) expect(isWebLink(u)).toBe(true);
        }
        const firstSoft = hits.findIndex(isSoft);
        if (firstSoft >= 0) expect(hits.slice(firstSoft).every(isSoft)).toBe(true);
      })
    );
  });

  it("puts sharp photos ahead of soft ones, each group in Openverse's order", () => {
    const r = (id: string, width: number): Record<string, unknown> => result({ id, width, height: 500 });
    const hits = parseHits({ results: [r("s1", 960), r("b1", 4000), r("s2", 1024), r("b2", 2400)] });
    expect(hits.map((h) => h.id)).toEqual(["b1", "b2", "s1", "s2"]);
  });

  it("calls a photo soft when its long side is under the sharp size", () => {
    expect(isSoft({ width: SHARP_SIDE - 1, height: 100 })).toBe(true);
    expect(isSoft({ width: 100, height: SHARP_SIDE })).toBe(false);
  });
});
