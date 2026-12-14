// Story O8: what the What next? card offers, what's ticked, and when it shows on the board.
import { describe, expect, it } from "vitest";
import fc from "fast-check";
import type { CycleEvent } from "./events";
import { reduce } from "./reduce";
import type { QuickStartId, WhatNextSettings } from "./whatnext";
import { QUICK_STARTS, parseWhatNext, quickStartDone, showWhatNext, whatNext } from "./whatnext";

const at = "2026-12-14T10:00:00Z";
const added: CycleEvent = {
  id: "a",
  at,
  v: 1,
  kind: "item-added",
  item: { id: "i1", name: "Cello", category: "Music", cadence: { kind: "daily" } },
};
const archived: CycleEvent = { id: "b", at: "2026-12-14T10:01:00Z", v: 1, kind: "item-archived", itemId: "i1" };
const effort: CycleEvent = { id: "c", at, v: 1, kind: "category-labeled", category: "Staying limber", label: "effort" };

const ids = fc.subarray(QUICK_STARTS.map((q) => q.id));
const settings: fc.Arbitrary<WhatNextSettings> = fc.record({ done: ids, dismissed: fc.boolean() });

describe("What next?", () => {
  it("offers only the quick starts that are built, in the card's order, ticked by this device's settings", () => {
    fc.assert(
      fc.property(settings, (s) => {
        const entries = whatNext(reduce([added]), s);
        expect(entries.map((e) => e.id)).toEqual(QUICK_STARTS.filter((q) => q.built).map((q) => q.id));
        for (const e of entries) expect(e.done).toBe(s.done.includes(e.id));
      })
    );
  });

  it("ticks an effort from the log, whatever this device says", () => {
    expect(quickStartDone("effort", reduce([added]), { done: [], dismissed: false })).toBe(false);
    expect(quickStartDone("effort", reduce([added, effort]), { done: [], dismissed: false })).toBe(true);
    expect(quickStartDone("device", reduce([added, effort]), { done: [], dismissed: false })).toBe(false);
  });

  it("ticks the public site from the log (W1), and a site-set with no repo unticks it", () => {
    const set: CycleEvent = { id: "s", at, v: 1, kind: "site-set", repo: "https://github.com/me/site" };
    const cleared: CycleEvent = { id: "t", at: "2026-12-14T11:00:00Z", v: 1, kind: "site-set" };
    const none = { done: [], dismissed: false };
    expect(quickStartDone("site", reduce([added]), none)).toBe(false);
    expect(quickStartDone("site", reduce([added, set]), none)).toBe(true);
    expect(quickStartDone("site", reduce([added, set, cleared]), none)).toBe(false);
  });

  it("shows on the board only with something in rotation, not put away, and something left to do", () => {
    fc.assert(
      fc.property(settings, fc.boolean(), fc.boolean(), (s, hasItem, isArchived) => {
        const events = hasItem ? (isArchived ? [added, archived] : [added]) : [];
        const state = reduce(events);
        const left = whatNext(state, s).some((e) => !e.done);
        expect(showWhatNext(state, s)).toBe(hasItem && !isArchived && !s.dismissed && left);
      })
    );
  });

  it("reads back what was stored, and nothing that isn't settings", () => {
    fc.assert(
      fc.property(settings, (s) => {
        expect(parseWhatNext(JSON.stringify(s))).toEqual({ done: QUICK_STARTS.map((q) => q.id).filter((id) => s.done.includes(id)), dismissed: s.dismissed });
      })
    );
    for (const bad of [null, undefined, "", "[", "null", "7", '{"done":"device"}']) {
      expect(parseWhatNext(bad)).toEqual({ done: [], dismissed: false });
    }
    const odd: QuickStartId[] = parseWhatNext('{"done":["device","pigeon"],"dismissed":"yes"}').done;
    expect(odd).toEqual(["device"]);
  });
});
