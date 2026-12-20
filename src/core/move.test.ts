// Story O14 (ADR-0048): changing an item's category, with or without the time it logged.
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { GENERAL, matchCategory } from "./categories";
import type { CycleEvent } from "./events";
import { moveItem } from "./move";
import { reduce } from "./reduce";

let n = 0;
const base = () => ({ id: `e${String(++n).padStart(4, "0")}`, at: new Date(Date.UTC(2026, 11, 18, 0, 0, n)).toISOString(), v: 1 as const });
const add = (id: string, category: string, subCategory?: string): CycleEvent => ({
  ...base(), kind: "item-added",
  item: { id, name: id, category, cadence: { kind: "daily" }, ...(subCategory !== undefined ? { subCategory } : {}) },
});
const log = (itemId: string, category: string, minutes: number): CycleEvent => ({
  ...base(), kind: "time-logged", entryId: `l${String(++n)}`, itemId, category, minutes, effectiveDate: "2026-12-18",
});
const total = (events: CycleEvent[], category: string): number =>
  reduce(events).logEntries.filter((l) => l.category === category).reduce((t, l) => t + (l.minutes ?? 0), 0);
function move(events: CycleEvent[], id: string, to: string, bring: boolean): CycleEvent[] {
  const state = reduce(events);
  const item = state.items[id];
  if (item === undefined) throw new Error("no item");
  return [...events, ...moveItem(state, item, to, bring).map((m): CycleEvent => ({ ...base(), ...m }))];
}

describe("moveItem", () => {
  it("property: the item moves; its time follows only when brought; nobody else's does, and no minute is lost", async () => {
    await fc.assert(
      fc.property(fc.array(fc.integer({ min: 1, max: 60 }), { maxLength: 5 }), fc.integer({ min: 1, max: 60 }), fc.boolean(), (mine, other, bring) => {
        const before = [add("puppy", GENERAL), add("sink", GENERAL), ...mine.map((m) => log("puppy", GENERAL, m)), log("sink", GENERAL, other)];
        const after = move(before, "puppy", "farm", bring);
        const sum = mine.reduce((a, b) => a + b, 0);
        expect(reduce(after).items["puppy"]?.category).toBe("farm");
        expect(reduce(after).items["sink"]?.category).toBe(GENERAL);
        expect(total(after, "farm")).toBe(bring ? sum : 0);
        expect(total(after, GENERAL)).toBe(bring ? other : other + sum);
      })
    );
  });

  it("brings a removed entry too, so putting it back finds it in the new category", () => {
    const entry = log("puppy", GENERAL, 20);
    if (entry.kind !== "time-logged") throw new Error("not a log");
    const fix = (removed: boolean): CycleEvent => ({ ...base(), kind: "log-corrected", targetEntryId: entry.entryId, patch: { removed } });
    const moved = move([add("puppy", GENERAL), entry, fix(true)], "puppy", "farm", true);
    expect(total([...moved, fix(false)], "farm")).toBe(20);
  });

  it("keeps the sub-category, and does nothing when it's already there", () => {
    const events = [add("am", "Practice", "Warm-up")];
    expect(reduce(move(events, "am", "Cello", true)).items["am"]).toMatchObject({ category: "Cello", subCategory: "Warm-up" });
    expect(move(events, "am", "Practice", true)).toEqual(events);
  });
});

describe("matchCategory", () => {
  it("uses the one already there when only the case differs", () => {
    expect(matchCategory(" cello ", ["Farm", "Cello"])).toBe("Cello");
    expect(matchCategory("cello", ["Cello", "cello"])).toBe("cello");
    expect(matchCategory("Art", ["Cello"])).toBe("Art");
  });
});
