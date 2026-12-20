// UAT finding 29: Today's balance gives each top-level category one share, children counted in.
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { buildCategories, byTopLevel } from "./categories";
import { minutesByCategory, minutesByCategoryTree } from "./rollup";
import type { LogEntryState } from "./types";

const NAMES = ["Art", "Cello", "Farm", "Music", "Ukulele"] as const;
const NOW = new Date(2026, 11, 18, 12, 0);
const name = fc.constantFrom(...NAMES);
const tree = fc.array(fc.tuple(name, name), { maxLength: 8 }).map((ps) =>
  buildCategories(ps.map(([category, parent], i) => ({
    id: `p${String(i)}`, at: `2026-12-18T10:00:0${String(i)}Z`, v: 1 as const, kind: "category-placed" as const, category, parent,
  })))
);
const entries = fc.array(fc.tuple(name, fc.integer({ min: 1, max: 60 })), { maxLength: 8 }).map((xs) =>
  xs.map(([category, minutes], i): LogEntryState => ({ id: `l${String(i)}`, eventId: `e${String(i)}`, at: NOW.toISOString(), category, effectiveDay: "2026-12-18", minutes }))
);

describe("byTopLevel", () => {
  it("property: every category is listed exactly once, however they're arranged", async () => {
    await fc.assert(
      fc.property(tree, (c) => {
        const listed = byTopLevel(c, NAMES).flatMap((g) => [g.top, ...g.under.map((u) => u.category)]);
        expect(listed.sort()).toEqual([...NAMES]);
      })
    );
  });

  it("property: the top-level shares add up to all the time logged, with none counted twice", async () => {
    await fc.assert(
      fc.property(tree, entries, (c, es) => {
        const t = minutesByCategoryTree(es, c, "day", NOW);
        const shares = byTopLevel(c, NAMES).reduce((n, g) => n + (t[g.top] ?? 0), 0);
        expect(shares).toBe(Object.values(minutesByCategory(es, "day", NOW)).reduce((a, b) => a + b, 0));
      })
    );
  });
});
