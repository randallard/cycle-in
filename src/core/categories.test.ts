// Story B2 (ADR-0025): the category table is a pure function of the event set.
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { ancestors, buildCategories, type Categories, researchUrl } from "./categories";
import type { CycleEvent } from "./events";
import { reduce } from "./reduce";
import { minutesByCategory, minutesByCategoryTree } from "./rollup";

const NAMES = ["Musicianship", "Cello", "Piano", "Sketching", "Painting"] as const;
const name = fc.constantFrom(...NAMES);

type Payload =
  | { kind: "category-placed"; category: string; parent?: string }
  | { kind: "category-labeled"; category: string; label?: "skill" | "effort" }
  | { kind: "category-renamed"; from: string; to: string };

const payload: fc.Arbitrary<Payload> = fc.oneof(
  fc.record({ kind: fc.constant("category-placed" as const), category: name, parent: name }),
  fc.record({ kind: fc.constant("category-placed" as const), category: name }),
  fc.record({
    kind: fc.constant("category-labeled" as const),
    category: name,
    label: fc.constantFrom("skill" as const, "effort" as const),
  }),
  fc.record({ kind: fc.constant("category-labeled" as const), category: name }),
  fc.record({ kind: fc.constant("category-renamed" as const), from: name, to: name })
);

function events(ps: readonly Payload[], start = 0): CycleEvent[] {
  return ps.map((p, i) => ({
    ...p,
    id: `e${String(start + i).padStart(4, "0")}`,
    at: new Date(Date.UTC(2026, 11, 13, 0, 0, start + i)).toISOString(),
    v: 1 as const,
  }));
}

const tableOf = (evs: readonly CycleEvent[]): Categories => reduce(evs).categories;

describe("the category table (ADR-0025)", () => {
  it("depends only on the set of events, not the order they arrive in", async () => {
    await fc.assert(
      fc.property(
        fc
          .array(payload, { maxLength: 30 })
          .chain((ps) => fc.tuple(fc.constant(events(ps)), fc.shuffledSubarray(events(ps), { minLength: ps.length }))),
        ([evs, shuffled]) => {
          expect(tableOf(shuffled)).toEqual(tableOf(evs));
        }
      )
    );
  });

  it("never puts a category under itself or makes a loop, whatever the events", async () => {
    await fc.assert(
      fc.property(fc.array(payload, { maxLength: 40 }), (ps) => {
        const t = tableOf(events(ps));
        for (const n of Object.keys(t.byName)) {
          const up = ancestors(t, n);
          expect(up).not.toContain(n);
          expect(new Set(up).size).toBe(up.length);
          // The walk ends at a top-level category.
          const top = up.at(-1);
          if (top !== undefined) expect(t.byName[top]?.parent).toBeUndefined();
        }
      })
    );
  });

  it("only ever maps an old name straight to a current one", async () => {
    await fc.assert(
      fc.property(fc.array(payload, { maxLength: 40 }), (ps) => {
        const t = tableOf(events(ps));
        for (const [old, cur] of Object.entries(t.alias)) {
          expect(cur).not.toBe(old);
          expect(t.alias[cur]).toBeUndefined();
          expect(t.byName[old]).toBeUndefined();
        }
      })
    );
  });

  it("is back where it was after a rename to a new name and back again", async () => {
    await fc.assert(
      fc.property(fc.array(payload, { maxLength: 30 }), name, (ps, pick) => {
        const before = events(ps);
        const t0 = tableOf(before);
        const x = t0.alias[pick] ?? pick; // a current name
        const there = events([{ kind: "category-renamed", from: x, to: "Fresh" }], ps.length);
        const back = events([{ kind: "category-renamed", from: "Fresh", to: x }], ps.length + 1);
        const t1 = tableOf([...before, ...there, ...back]);
        const { Fresh, ...alias } = t1.alias;
        expect(Fresh).toBe(x);
        expect(alias).toEqual(t0.alias);
        expect(t1.byName).toEqual(t0.byName);
      })
    );
  });

  it("adds each category's minutes to every category above it", async () => {
    await fc.assert(
      fc.property(
        fc.array(payload, { maxLength: 30 }),
        fc.array(fc.record({ category: name, minutes: fc.integer({ min: 1, max: 120 }) }), { maxLength: 20 }),
        (ps, logs) => {
          const logEvents: CycleEvent[] = logs.map((l, i) => ({
            kind: "time-logged",
            entryId: `l${String(i)}`,
            category: l.category,
            minutes: l.minutes,
            effectiveDate: "2026-12-13",
            id: `l${String(i).padStart(4, "0")}`,
            at: "2026-12-13T12:00:00.000Z",
            v: 1,
          }));
          const s = reduce([...events(ps), ...logEvents]);
          const now = new Date(2026, 11, 13, 12);
          const own = minutesByCategory(s.logEntries, "day", now);
          const tree = minutesByCategoryTree(s.logEntries, s.categories, "day", now);
          const cats = new Set([...Object.keys(own), ...Object.keys(tree)]);
          for (const c of cats) {
            const expected = Object.entries(own)
              .filter(([n]) => n === c || ancestors(s.categories, n).includes(c))
              .reduce((a, [, m]) => a + m, 0);
            expect(tree[c] ?? 0).toBe(expected);
          }
          const total = Object.values(own).reduce((a, m) => a + m, 0);
          expect(total).toBe(logs.reduce((a, l) => a + l.minutes, 0));
        }
      )
    );
  });
});

describe("efforts, skills and renames", () => {
  it("puts Cello under Musicianship with labels, and counts Cello's time toward both", () => {
    const s = reduce([
      ...events([
        { kind: "category-labeled", category: "Musicianship", label: "effort" },
        { kind: "category-labeled", category: "Cello", label: "skill" },
        { kind: "category-placed", category: "Cello", parent: "Musicianship" },
      ]),
      { kind: "time-logged", entryId: "t1", category: "Cello", minutes: 20, effectiveDate: "2026-12-13", id: "t1", at: "2026-12-13T09:00:00.000Z", v: 1 },
    ]);
    expect(s.categories.byName).toEqual({
      Musicianship: { label: "effort" },
      Cello: { parent: "Musicianship", label: "skill" },
    });
    const tree = minutesByCategoryTree(s.logEntries, s.categories, "day", new Date(2026, 11, 13, 12));
    expect(tree).toEqual({ Cello: 20, Musicianship: 20 });
  });

  it("reads old names as the new one on items and log entries, and merges onto an existing name", () => {
    const s = reduce([
      { kind: "item-added", item: { id: "i1", name: "Scales", category: "Celo", cadence: { kind: "daily" } }, id: "a1", at: "2026-12-13T08:00:00.000Z", v: 1 },
      { kind: "time-logged", entryId: "t1", category: "Celo", minutes: 5, effectiveDate: "2026-12-13", id: "a2", at: "2026-12-13T08:30:00.000Z", v: 1 },
      { kind: "category-labeled", category: "Celo", label: "skill", id: "a3", at: "2026-12-13T09:00:00.000Z", v: 1 },
      { kind: "category-placed", category: "Cello", parent: "Musicianship", id: "a4", at: "2026-12-13T09:01:00.000Z", v: 1 },
      { kind: "category-renamed", from: "Celo", to: "Cello", id: "a5", at: "2026-12-13T09:02:00.000Z", v: 1 },
    ]);
    expect(s.items.i1?.category).toBe("Cello");
    expect(s.logEntries[0]?.category).toBe("Cello");
    expect(s.categories.alias).toEqual({ Celo: "Cello" });
    // The merge target keeps its parent and takes the label it didn't have.
    expect(s.categories.byName.Cello).toEqual({ parent: "Musicianship", label: "skill" });
  });

  it("skips names that are blank or too long, and payloads that aren't strings", () => {
    const t = buildCategories([
      { kind: "category-labeled", category: "   ", label: "effort", id: "b1", at: "2026-12-13T00:00:00.000Z", v: 1 },
      { kind: "category-labeled", category: "x".repeat(61), label: "effort", id: "b2", at: "2026-12-13T00:00:01.000Z", v: 1 },
      // cast (any-registry): a malformed payload from an import, which only checks the envelope.
      { kind: "category-placed", category: 7 as unknown as string, parent: "A", id: "b3", at: "2026-12-13T00:00:02.000Z", v: 1 },
      { kind: "category-renamed", from: "A", to: "", id: "b4", at: "2026-12-13T00:00:03.000Z", v: 1 },
    ]);
    expect(t).toEqual({ byName: {}, alias: {} });
  });

  it("clears a parent and a label when the event leaves them out", () => {
    const t = tableOf(
      events([
        { kind: "category-placed", category: "Cello", parent: "Musicianship" },
        { kind: "category-labeled", category: "Cello", label: "skill" },
        { kind: "category-placed", category: "Cello" },
        { kind: "category-labeled", category: "Cello" },
      ])
    );
    expect(t.byName).toEqual({});
  });
});

describe("an effort's research (ADR-0068)", () => {
  const at = (n: number) => ({ id: `r${String(n)}`, at: `2026-12-23T09:00:0${String(n)}.000Z`, v: 1 as const });

  it("keeps the last address, follows a rename, and is taken off", () => {
    const said = { ...at(1), kind: "category-researched" as const, category: "Staying limber", url: "https://me.github.io/research-flexibility/" };
    const renamed = { ...at(2), kind: "category-renamed" as const, from: "Staying limber", to: "Flexibility" };
    expect(buildCategories([said, renamed]).byName).toEqual({ Flexibility: { research: "https://me.github.io/research-flexibility/" } });
    expect(buildCategories([said, renamed, { ...at(3), kind: "category-researched", category: "Flexibility" }]).byName).toEqual({});
  });

  it("reads what's typed, and nothing that isn't a web address", () => {
    expect(researchUrl(" me.github.io/research-x/ ")).toBe("https://me.github.io/research-x/");
    for (const bad of ["", "flexibility", "javascript:alert(1)", "javascript://example.org/%0aalert(1)", "ftp://example.org/x", "data:text/html,x", "https://me:pw@example.org/", `https://example.org/${"x".repeat(300)}`, 7, undefined]) expect(researchUrl(bad)).toBeUndefined();
  });

  it("whatever a payload says, only a web address is ever kept", async () => {
    await fc.assert(
      fc.property(fc.oneof(fc.string(), fc.webUrl(), fc.constantFrom("javascript://example.org/%0aalert(1)", "vbscript://x.y/z", "//x.y", "JAVASCRIPT:x.y")), (url) => {
        const kept = buildCategories([{ ...at(1), kind: "category-researched", category: "A", url }]).byName["A"]?.research;
        if (kept !== undefined) expect(kept).toMatch(/^https?:\/\/[^\s"<>]+$/);
      })
    );
  });
});
