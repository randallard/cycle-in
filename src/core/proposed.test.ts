// Story A1: what's proposed is changed and picked from before any of it is added.
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { HandedList } from "./handover";
import { change, changing, picked, propose, tick, type Proposed } from "./proposed";

const list: fc.Arbitrary<HandedList> = fc.record({
  category: fc.constant("House"),
  items: fc.uniqueArray(fc.record({ id: fc.constantFrom("a", "b", "c", "d", "e"), name: fc.constantFrom("Hens", "Post", "Bins"), cadence: fc.constant({ kind: "daily" as const }) }), { minLength: 1, selector: (i) => i.id }),
});
const id: fc.Arbitrary<string> = fc.constantFrom("a", "b", "c", "d", "e", "not-there");
const step: fc.Arbitrary<(p: Proposed) => Proposed> = fc.oneof(
  fc.tuple(id, fc.boolean()).map(([i, on]) => (p: Proposed) => tick(p, i, on)),
  fc.option(id, { nil: undefined }).map((i) => (p: Proposed) => changing(p, i)),
  fc.tuple(id, fc.string({ maxLength: 130 })).map(([i, name]) => (p: Proposed) => change(p, { id: i, name, cadence: { kind: "weekly" } }) ?? p)
);

describe("what's proposed (A1)", () => {
  it("whatever is done to it, only what was offered can be added, once each, with a name, and never what's here", async () => {
    await fc.assert(
      fc.property(list, fc.array(step), fc.array(id), (l, steps, here) => {
        const have = new Set(here);
        const out = picked(steps.reduce((p, f) => f(p), propose(l)), have);
        const offered = l.items.map((i) => i.id);
        expect(out.map((i) => i.id)).toEqual(offered.filter((x) => out.some((o) => o.id === x)));
        for (const i of out) {
          expect(have.has(i.id)).toBe(false);
          expect(i.name.trim()).toBe(i.name);
          expect(i.name).not.toBe("");
        }
      })
    );
  });
  it("starts with all of it ticked, and unticking takes out just that one", async () => {
    await fc.assert(
      fc.property(list, id, (l, x) => {
        const p = propose(l);
        expect(picked(p, new Set())).toEqual(l.items);
        expect(picked(tick(p, x, false), new Set())).toEqual(l.items.filter((i) => i.id !== x));
        expect(picked(tick(tick(p, x, false), x, true), new Set())).toEqual(l.items);
      })
    );
  });
  it("a change keeps the id, ticks it and closes the form; one with no name is refused", () => {
    const p = changing(tick(propose({ category: "House", items: [{ id: "a", name: "Hens", cadence: { kind: "daily" } }] }), "a", false), "a");
    const next = change(p, { id: "a", name: " Feed the hens ", cadence: { kind: "weekly" }, howto: "Two scoops" });
    expect(next).toEqual({ category: "House", off: [], items: [{ id: "a", name: "Feed the hens", cadence: { kind: "weekly" }, howto: "Two scoops" }] });
    expect(changing({ ...p, into: "Farm" }, undefined).into).toBe("Farm");
    expect(change(p, { id: "a", name: "  ", cadence: { kind: "daily" } })).toBeUndefined();
  });
});
