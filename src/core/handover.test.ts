// Story S1 (ADR-0061): a list handed over in a link.
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { handoverUrl, listFrom, listOf, type HandedList } from "./handover";
import type { ItemState } from "./types";

const item = (over: Partial<ItemState>): ItemState => ({ id: "a", name: "Hens", category: "Farm", cadence: { kind: "daily" }, held: false, archived: false, ...over });
const words = fc.string({ unit: "grapheme", minLength: 1, maxLength: 30 }).filter((s) => s.trim() === s && s !== "" && !s.includes("\r") && s.length <= 60);
const list: fc.Arbitrary<HandedList> = fc.record({
  category: words,
  items: fc.uniqueArray(fc.record({ id: fc.uuid(), name: words, cadence: fc.constantFrom({ kind: "daily" as const, atTime: { hour: 7, minute: 30 } }, { kind: "weekly" as const }, { kind: "weekly" as const, days: [1, 3, 5], everyDay: true as const }, { kind: "weekly" as const, days: [6, 0] }, { kind: "one-off" as const, due: "2026-12-30" }), howto: words }, { requiredKeys: ["id", "name", "cadence"] }), { minLength: 1, maxLength: 12, selector: (i) => i.id }),
});
const hashOf = (l: HandedList): string => new URL(handoverUrl("https://a.example/cycle-in/?x=1#y", l)).hash;

describe("a list in a link (ADR-0061)", () => {
  it("arrives as it was sent, whatever is in the names, and none of it is in what the site is asked for", async () => {
    await fc.assert(
      fc.property(list, (l) => {
        expect(listFrom(hashOf(l))).toEqual(l);
        const u = new URL(handoverUrl("https://a.example/cycle-in/?x=1#y", l));
        expect(u.origin + u.pathname + u.search).toBe("https://a.example/cycle-in/");
      })
    );
  });
  it("cut short anywhere, it's refused, never part of a list", async () => {
    await fc.assert(fc.property(list, fc.nat(), (l, n) => { const h = hashOf(l); expect(listFrom(h.slice(0, n % h.length))).toBeUndefined(); }));
  });
  it("anything else is refused", async () => {
    await fc.assert(fc.property(fc.oneof(fc.string(), fc.json()), (s) => { expect(listFrom(`#list=${btoa(encodeURIComponent(s))}`)).toBeUndefined(); }));
  });
  it("holds only names and how often, of what's still to do in that category", () => {
    const l = listOf("Farm", [
      item({ id: "a", howto: "Two scoops", subCategory: "SECRET", lastDoneDay: "2026-12-01", shared: true }),
      item({ id: "b", name: "Put away", archived: true }),
      item({ id: "c", name: "Done once", cadence: { kind: "one-off" }, lastDoneDay: "2026-12-01" }),
      item({ id: "d", name: "Cello", category: "Music" }),
    ]);
    expect(l).toEqual({ category: "Farm", items: [{ id: "a", name: "Hens", cadence: { kind: "daily" }, howto: "Two scoops" }] });
  });
});
