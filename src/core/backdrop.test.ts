// Story M1 (ADR-0031, ADR-0032): a photo behind the app, with text still at WCAG AA.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import {
  ANY_TONE,
  CENTRE,
  DARK,
  DIALOG_START,
  LIGHT,
  MAX_SIDE,
  classifyLink,
  coverKeeps,
  coverPosition,
  dialogReduce,
  fitFor,
  fitWithin,
  frostFor,
  shiftChannel,
  shiftCss,
  shiftFor,
  shiftTone,
  parseStyle,
  nextPhoto,
  parseShown,
  subjectAt,
  toneOf,
} from "./backdrop";
import type { DialogAction, DialogState, PhotoShift, Size, Tone } from "./backdrop";
import { AA, contrast, over, parseHex } from "./contrast";
import type { Rgb } from "./contrast";

const byte = fc.integer({ min: 0, max: 255 });
const rgb: fc.Arbitrary<Rgb> = fc.tuple(byte, byte, byte);
/** A tone: two corners, darker channel by channel than lighter. */
const tone: fc.Arbitrary<Tone> = fc.tuple(rgb, rgb).map(([a, b]) => ({
  dark: [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2])],
  light: [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2])],
}));
/** A colour inside a tone's box. */
const within = (t: Tone): fc.Arbitrary<Rgb> =>
  fc.tuple(
    fc.integer({ min: t.dark[0], max: t.light[0] }),
    fc.integer({ min: t.dark[1], max: t.light[1] }),
    fc.integer({ min: t.dark[2], max: t.light[2] })
  );
const size: fc.Arbitrary<Size> = fc.record({
  width: fc.integer({ min: 1, max: 12000 }),
  height: fc.integer({ min: 1, max: 12000 }),
});
const view: fc.Arbitrary<Size> = fc.record({
  width: fc.integer({ min: 200, max: 4000 }),
  height: fc.integer({ min: 200, max: 4000 }),
});
const frac = fc.double({ min: 0, max: 1, noNaN: true });

describe("contrast arithmetic", () => {
  it("matches WCAG's own end points", () => {
    expect(contrast([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 5);
    expect(contrast([119, 119, 119], [255, 255, 255])).toBeCloseTo(4.48, 2);
  });
  it("is symmetric and at least 1", async () => {
    await fc.assert(
      fc.property(rgb, rgb, (a, b) => {
        expect(contrast(a, b)).toBeCloseTo(contrast(b, a), 9);
        expect(contrast(a, b)).toBeGreaterThanOrEqual(1);
      })
    );
  });
});

describe("the frosted panels mirror the stylesheet", () => {
  const css = readFileSync(new URL("../ui/style.css", import.meta.url), "utf8");
  const after = (marker: string, from = 0): string => {
    const i = css.indexOf(marker, from);
    if (i < 0) throw new Error(`${marker} not found`);
    return css.slice(i, css.indexOf("}", i));
  };
  const darkTheme = after(":root {");
  const lightTheme = after(":root {", css.indexOf("prefers-color-scheme: light"));
  const frostAt = css.indexOf("Frosted panels (ADR-0032)");
  const darkFrost = after('html[data-bg="frost"] {', frostAt);
  const lightFrost = after('html[data-bg="frost"] {', css.indexOf("prefers-color-scheme: light", frostAt));
  const token = (b: string, name: string): Rgb => {
    const m = new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`).exec(b);
    const c = m?.[1] !== undefined ? parseHex(m[1]) : undefined;
    if (c === undefined) throw new Error(`--${name} not found`);
    return c;
  };
  const pct = (b: string): number => Number(/--frost-alpha:\s*(\d+)%/.exec(b)?.[1] ?? NaN) / 100;
  for (const [name, f, theme, frost] of [["dark", DARK, darkTheme, darkFrost], ["light", LIGHT, lightTheme, lightFrost]] as const) {
    it(`${name}: the panel, its opacity and the text colours over a photo`, () => {
      expect(f.panel).toEqual(token(theme, "panel"));
      expect(f.inks).toEqual(["ink", "ink-2", "ink-3", "overdue"].map((n) => token(frost, n)));
      expect(f.alpha).toBe(pct(frost));
    });
    it(`${name}: the stronger text colours hold AA on the solid panel and panel-2 too`, () => {
      for (const ink of f.inks) {
        expect(contrast(ink, token(theme, "panel"))).toBeGreaterThanOrEqual(AA);
        expect(contrast(ink, token(theme, "panel-2"))).toBeGreaterThanOrEqual(AA);
      }
    });
  }
});

describe("frosted panels hold AA over the photo (ADR-0032)", () => {
  for (const [name, f] of [["dark", DARK], ["light", LIGHT]] as const) {
    it(`${name}: every text colour holds AA over every colour in the photo, through the shift and the panel`, async () => {
      await fc.assert(
        fc.property(
          tone.chain((t) => fc.tuple(fc.constant(t), within(t))),
          ([t, photo]) => {
            const s = shiftFor(f, t);
            const shifted: Rgb = [shiftChannel(photo[0], s), shiftChannel(photo[1], s), shiftChannel(photo[2], s)];
            const behind = over(f.panel, f.alpha, shifted);
            for (const ink of f.inks) expect(contrast(ink, behind)).toBeGreaterThanOrEqual(AA);
          }
        ),
        { numRuns: 400 }
      );
    });
    it(`${name}: the shift is a level from 0 to 1, of the theme's kind`, async () => {
      await fc.assert(
        fc.property(tone, (t) => {
          const s = shiftFor(f, t);
          expect(s.kind).toBe(f.shift);
          expect(s.level).toBeGreaterThanOrEqual(0);
          expect(s.level).toBeLessThanOrEqual(1);
        })
      );
    });
  }
  it("a shift rises with the channel and keeps a tone's corners in order", async () => {
    const shift: fc.Arbitrary<PhotoShift> = fc.record({ kind: fc.constantFrom("dim" as const, "lift" as const), level: frac });
    await fc.assert(
      fc.property(shift, byte, byte, (s, a, b) => {
        const [lo, hi] = a <= b ? [a, b] : [b, a];
        expect(shiftChannel(lo, s)).toBeLessThanOrEqual(shiftChannel(hi, s) + 1e-9);
        expect(shiftChannel(255, s)).toBeLessThanOrEqual(255);
        expect(shiftChannel(0, s)).toBeGreaterThanOrEqual(0);
      })
    );
    const t = shiftTone({ dark: [0, 0, 0], light: [255, 255, 255] }, { kind: "lift", level: 0.5 });
    expect(t.light).toEqual([255, 255, 255]); // lifting keeps white white
    expect(t.dark[0]).toBeCloseTo(85, 0); // and black becomes a third of the way to it
  });
  it("level 1 leaves the photo as it is", async () => {
    await fc.assert(
      fc.property(byte, (v) => {
        expect(shiftChannel(v, { kind: "dim", level: 1 })).toBeCloseTo(v, 9);
        expect(shiftChannel(v, { kind: "lift", level: 1 })).toBeCloseTo(v, 9);
      })
    );
  });
  it("writes the CSS the shift stands for", () => {
    expect(shiftCss({ kind: "dim", level: 0.44 })).toBe("brightness(0.44)");
    expect(shiftCss({ kind: "lift", level: 0.25 })).toBe("contrast(0.25) brightness(1.6)");
  });
  it("a photo of unknown tone is shifted at least as far as any measured photo", async () => {
    const any = frostFor(ANY_TONE);
    await fc.assert(
      fc.property(tone, (t) => {
        const g = frostFor(t);
        expect(g.dark.level).toBeGreaterThanOrEqual(any.dark.level);
        expect(g.light.level).toBeGreaterThanOrEqual(any.light.level);
      })
    );
  });
  it("shows a real share of the photo even when it could be anything", () => {
    const any = frostFor(ANY_TONE);
    expect(any.dark.level).toBeGreaterThanOrEqual(0.4); // up to 40% of its brightness, through a 30% panel
    expect(any.light.level).toBeGreaterThanOrEqual(0.2); // its darks lifted no further than mid-grey
  });
});

describe("toneOf", () => {
  it("takes each channel's extremes", () => {
    expect(toneOf([10, 200, 30, 255, 250, 5, 40, 255])).toEqual({ light: [250, 200, 40], dark: [10, 5, 30] });
  });
  it("assumes anything of an empty image", () => {
    expect(toneOf([])).toEqual(ANY_TONE);
  });
  it("every pixel lies inside the tone", async () => {
    await fc.assert(
      fc.property(fc.array(rgb, { minLength: 1, maxLength: 50 }), (px) => {
        const t = toneOf(px.flatMap((p) => [...p, 255]));
        for (const p of px) {
          for (let c = 0; c < 3; c++) {
            expect(p[c]).toBeGreaterThanOrEqual(t.dark[c] ?? -1);
            expect(p[c]).toBeLessThanOrEqual(t.light[c] ?? 256);
          }
        }
      })
    );
  });
});

describe("sizes and fit", () => {
  it("fitWithin keeps the long side within the limit, never enlarges, keeps the shape", async () => {
    await fc.assert(
      fc.property(size, (s) => {
        const f = fitWithin(s);
        expect(Math.max(f.width, f.height)).toBeLessThanOrEqual(MAX_SIDE);
        expect(f.width).toBeLessThanOrEqual(s.width);
        expect(f.height).toBeLessThanOrEqual(s.height);
        expect(f.width).toBeGreaterThanOrEqual(1);
        expect(f.height).toBeGreaterThanOrEqual(1);
        // the shape is kept to within the rounding of one pixel on the short side
        if (Math.max(s.width, s.height) > MAX_SIDE) {
          expect(Math.abs(f.width * s.height - f.height * s.width)).toBeLessThanOrEqual(Math.max(s.width, s.height));
        }
      })
    );
  });
  it("a tall phone photo on a wide screen shows whole; the same way round fills", () => {
    expect(fitFor({ width: 1848, height: 4000 }, { width: 1920, height: 1080 })).toBe("whole");
    expect(fitFor({ width: 2000, height: 1333 }, { width: 1920, height: 1080 })).toBe("cover");
    expect(fitFor({ width: 1500, height: 2000 }, { width: 390, height: 844 })).toBe("cover");
  });
  it("shows whole only a photo taller than the screen that filling would crop by more than half", async () => {
    await fc.assert(
      fc.property(size, view, (p, v) => {
        const taller = p.height / p.width > v.height / v.width;
        expect(fitFor(p, v) === "whole").toBe(taller && coverKeeps(p, v) < 0.5);
      })
    );
  });
  it("a wide photo on a phone fills, centred on its subject", () => {
    expect(fitFor({ width: 2000, height: 1333 }, { width: 390, height: 844 })).toBe("cover");
  });
});

describe("coverPosition keeps the subject on screen", () => {
  it("the subject is always inside the screen, and centred when the photo allows", async () => {
    await fc.assert(
      fc.property(size, view, frac, frac, (p, v, x, y) => {
        const pos = coverPosition({ x, y }, p, v);
        const scale = Math.max(v.width / p.width, v.height / p.height);
        const check = (f: number, img: number, box: number, pct: number): void => {
          expect(pct).toBeGreaterThanOrEqual(0);
          expect(pct).toBeLessThanOrEqual(100);
          const spare = img * scale - box;
          const shift = (spare * pct) / 100; // how much of the photo is cut off the start
          const at = f * img * scale - shift; // where the subject lands on the screen
          expect(at).toBeGreaterThanOrEqual(-1e-6);
          expect(at).toBeLessThanOrEqual(box + 1e-6);
          const ideal = f * img * scale - box / 2;
          if (spare > 1e-9 && ideal >= 0 && ideal <= spare) expect(at).toBeCloseTo(box / 2, 6);
        };
        check(x, p.width, v.width, pos.x);
        check(y, p.height, v.height, pos.y);
      })
    );
  });
  it("the centre stays the centre", () => {
    expect(coverPosition(CENTRE, { width: 2000, height: 1333 }, { width: 390, height: 844 })).toEqual({ x: 50, y: 50 });
  });
  it("a tap names the subject as fractions of the box, held inside it", () => {
    expect(subjectAt(30, 60, { width: 300, height: 200 })).toEqual({ x: 0.1, y: 0.3 });
    expect(subjectAt(-5, 900, { width: 300, height: 200 })).toEqual({ x: 0, y: 1 });
  });
});

describe("links", () => {
  it("sorts pasted links", () => {
    expect(classifyLink("https://cdn.discordapp.com/attachments/1/2/a.png?ex=1")).toEqual({
      kind: "image",
      url: "https://cdn.discordapp.com/attachments/1/2/a.png?ex=1",
    });
    expect(classifyLink(" https://www.instagram.com/p/abc/ ")).toEqual({ kind: "page", host: "instagram.com" });
    expect(classifyLink("https://photos.app.goo.gl/xyz")).toEqual({ kind: "page", host: "photos.app.goo.gl" });
    expect(classifyLink("javascript:alert(1)")).toEqual({ kind: "invalid" });
    expect(classifyLink("data:image/png;base64,AAAA")).toEqual({ kind: "invalid" });
    expect(classifyLink("not a link")).toEqual({ kind: "invalid" });
  });
  it("only ever hands back http(s) links to fetch", async () => {
    await fc.assert(
      fc.property(fc.webUrl({ validSchemes: ["http", "https", "ftp", "file"] }), (u) => {
        const k = classifyLink(u);
        if (k.kind === "image") expect(k.url).toMatch(/^https?:/);
      })
    );
  });
});

describe("style and the photo shown", () => {
  it("an unknown or missing style is frosted panels", () => {
    expect(parseStyle(null)).toBe("frost");
    expect(parseStyle("scrim")).toBe("frost");
    expect(parseStyle("window")).toBe("window");
  });
});

describe("which photo shows (story M2)", () => {
  const ids = fc.uniqueArray(fc.constantFrom("a", "b", "c", "d", "e", "f"), { maxLength: 6 });
  const r = fc.double({ min: 0, max: 1, maxExcluded: true, noNaN: true });
  it("never repeats the last photo when there's another", async () => {
    await fc.assert(
      fc.property(ids, fc.option(fc.constantFrom("a", "b", "c", "x"), { nil: undefined }), r, (ps, last, x) => {
        const next = nextPhoto(ps, last, x);
        if (ps.length === 0) expect(next).toBeUndefined();
        else expect(ps).toContain(next);
        if (ps.length > 1) expect(next).not.toBe(last);
        if (ps.length === 1) expect(next).toBe(ps[0]);
      })
    );
  });
  it("doesn't depend on the order the photos are read in", async () => {
    await fc.assert(
      fc.property(ids, r, (ps, x) => {
        expect(nextPhoto([...ps].reverse(), undefined, x)).toBe(nextPhoto(ps, undefined, x));
      })
    );
  });
  it("can reach every other photo", () => {
    const seen = new Set<string | undefined>();
    for (let i = 0; i < 10; i++) seen.add(nextPhoto(["a", "b", "c", "d"], "b", i / 10));
    expect([...seen].sort()).toEqual(["a", "c", "d"]);
  });
  it("reads back only a well-formed record", () => {
    expect(parseShown('{"id":"a","day":"2026-12-13"}')).toEqual({ id: "a", day: "2026-12-13" });
    expect(parseShown(null)).toBeUndefined();
    expect(parseShown("not json")).toBeUndefined();
    expect(parseShown('{"id":3}')).toBeUndefined();
    expect(parseShown('"a"')).toBeUndefined();
  });
});

describe("the Background dialog's reducer", () => {
  const action: fc.Arbitrary<DialogAction> = fc.oneof(
    fc.constant({ type: "add-started" } as const),
    fc.record({ type: fc.constant("added" as const), id: fc.constantFrom("p1", "p2", "p3") }),
    fc.record({ type: fc.constant("add-failed" as const), text: fc.constant("nope") }),
    fc.record({ type: fc.constant("edit" as const), id: fc.constantFrom("p1", "p2", "p3") }),
    fc.constant({ type: "done-editing" } as const),
    fc.record({ type: fc.constant("removed" as const), id: fc.constantFrom("p1", "p2", "p3") }),
    fc.constant({ type: "closed" } as const),
    // M4: a backup said, an import with or without the style question, and its answer.
    fc.record({ type: fc.constant("said" as const), text: fc.constant("saved"), error: fc.boolean() }),
    fc.oneof(
      fc.constant({ type: "imported", text: "added" } as const),
      fc.constant({ type: "imported", text: "added", ask: { there: "window", here: "frost" } } as const),
      fc.constant({ type: "imported", text: "added", ask: { there: "none" } } as const)
    ),
    fc.constant({ type: "answered", text: "ok" } as const)
  );
  it("never edits a removed photo, and never edits while adding", async () => {
    await fc.assert(
      fc.property(fc.array(action, { maxLength: 40 }), (as) => {
        let s: DialogState = DIALOG_START;
        const gone = new Set<string>();
        for (const a of as) {
          if (a.type === "edit" && gone.has(a.id)) continue; // the dialog only offers photos it holds
          s = dialogReduce(s, a);
          if (a.type === "removed") gone.add(a.id);
          if (a.type === "added") gone.delete(a.id);
          if (s.editing !== undefined) {
            expect(gone.has(s.editing)).toBe(false);
            expect(s.busy).toBe(false);
          }
        }
      })
    );
  });
  it("the style question comes only from an import, and an answer or closing always clears it (M4)", async () => {
    await fc.assert(
      fc.property(fc.array(action, { maxLength: 40 }), (as) => {
        let s: DialogState = DIALOG_START;
        for (const a of as) {
          const had = s.ask;
          s = dialogReduce(s, a);
          if (s.ask !== undefined && had === undefined) expect(a.type).toBe("imported");
          if (a.type === "answered") expect(s.ask).toBeUndefined();
          if (a.type === "closed" && !s.busy) expect(s.ask).toBeUndefined();
        }
      })
    );
  });
  it("only a finished or failed add, or import, ends the wait", async () => {
    await fc.assert(
      fc.property(fc.array(action, { maxLength: 40 }), (as) => {
        let s: DialogState = DIALOG_START;
        for (const a of as) {
          const was = s.busy;
          s = dialogReduce(s, a);
          if (was && !s.busy) expect(["added", "add-failed", "imported"]).toContain(a.type);
          if (!was && s.busy) expect(a.type).toBe("add-started");
        }
      })
    );
  });
});
