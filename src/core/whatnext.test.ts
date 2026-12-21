// Story O8: what the What next? card offers, what's ticked, and when it shows on the board.
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import type { CycleEvent } from "./events";
import { reduce } from "./reduce";
import type { QuickStartId, WhatNextSettings } from "./whatnext";
import { DEVICE_STEPS, JOIN_STEPS, POST_STEPS, QUICK_STARTS, SHARE_STEPS, SITE_STEPS, parseGuide, parseWhatNext, postCandidates, quickStartDone, showWhatNext, whatNext } from "./whatnext";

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
  it("offers only the quick starts that are built, in the card's order, ticked by this device's settings", async () => {
    await fc.assert(
      fc.property(settings, (s) => {
        const entries = whatNext(reduce([added]), s);
        const offered = QUICK_STARTS.filter((q) => q.built && (q.after === undefined || s.done.includes(q.after)));
        expect(entries.map((e) => e.id)).toEqual(offered.map((q) => q.id));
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

  it("shows on the board, an empty one too, until it's put away or there's nothing left to do", async () => {
    await fc.assert(
      fc.property(settings, fc.boolean(), fc.boolean(), (s, hasItem, isArchived) => {
        const events = hasItem ? (isArchived ? [added, archived] : [added]) : [];
        const state = reduce(events);
        const left = whatNext(state, s).some((e) => !e.done);
        expect(showWhatNext(state, s)).toBe(!s.dismissed && left);
      })
    );
  });

  it("offers a first post only once there's a site, and ticks it from a post in the log (O13)", () => {
    const set: CycleEvent = { id: "s", at, v: 1, kind: "site-set", repo: "https://github.com/me/site" };
    const post: CycleEvent = { id: "p", at, v: 1, kind: "post-published", itemId: "i1", dir: "2026-12-14-cello", title: "Cello", item: "cello" };
    const none = { done: [], dismissed: false };
    expect(whatNext(reduce([added]), none).map((e) => e.id)).not.toContain("post");
    const withSite = whatNext(reduce([added, set]), none).find((e) => e.id === "post");
    expect(withSite?.done).toBe(false);
    expect(whatNext(reduce([added, set, post]), none).find((e) => e.id === "post")?.done).toBe(true);
  });

  it("offers for a first post the items in rotation, latest check-in first, then by name, at most max (O13)", async () => {
    const name = fc.constantFrom("Cello", "Water", "Stretch", "Licence", "Banjo");
    const arbItems = fc.uniqueArray(
      fc.record({ id: fc.constantFrom("a", "b", "c", "d", "e", "f"), name, archived: fc.boolean(), logs: fc.array(fc.integer({ min: 0, max: 5000 }), { maxLength: 3 }) }),
      { selector: (r) => r.id, maxLength: 6 }
    );
    await fc.assert(
      fc.property(arbItems, fc.integer({ min: 1, max: 8 }), (items, max) => {
        const events: CycleEvent[] = [];
        let n = 0;
        for (const it of items) {
          events.push({ id: `add-${it.id}`, at, v: 1, kind: "item-added", item: { id: it.id, name: it.name, category: "Music", cadence: { kind: "daily" } } });
          for (const m of it.logs) {
            n += 1;
            const when = new Date(Date.parse(at) + m * 60_000).toISOString();
            events.push({ id: `log-${String(n)}`, at: when, v: 1, kind: "time-logged", entryId: `e${String(n)}`, category: "Music", itemId: it.id, effectiveDate: "2026-12-14" });
          }
          if (it.archived) events.push({ id: `arc-${it.id}`, at: "2026-12-15T00:00:00Z", v: 1, kind: "item-archived", itemId: it.id });
        }
        const got = postCandidates(reduce(events), max);
        const live = items.filter((i) => !i.archived);
        expect(got.length).toBe(Math.min(max, live.length));
        expect(got.every((g) => live.some((i) => i.id === g.id))).toBe(true);
        const latest = (id: string): number => Math.max(-Infinity, ...(items.find((i) => i.id === id)?.logs ?? []));
        for (let k = 1; k < got.length; k++) {
          const a = got[k - 1];
          const b = got[k];
          if (a === undefined || b === undefined) continue;
          expect(latest(a.id) >= latest(b.id)).toBe(true);
          if (latest(a.id) === latest(b.id)) expect(a.name.localeCompare(b.name) <= 0).toBe(true);
        }
        // Nothing left out ranks above what's offered.
        const left = live.filter((i) => !got.some((g) => g.id === i.id));
        const lowest = got.at(-1);
        if (lowest !== undefined) for (const l of left) expect(latest(l.id) <= latest(lowest.id)).toBe(true);
      })
    );
  });

  it("reads back what was stored, and nothing that isn't settings", async () => {
    await fc.assert(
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

describe("a quick start kept in this browser (W18)", () => {
  it("reads back as it was kept, for every guide and step", async () => {
    const lists = [
      { id: "device" as const, steps: [...DEVICE_STEPS] },
      { id: "post" as const, steps: [...POST_STEPS] },
      { id: "site" as const, steps: [...SITE_STEPS] },
      { id: "site" as const, mode: "share" as const, steps: [...SHARE_STEPS], org: "our-farm" },
      { id: "site" as const, mode: "join" as const, steps: [...JOIN_STEPS], prefill: { owner: "our-farm", repo: "meadow" } },
    ];
    await fc.assert(
      fc.property(fc.constantFrom(...lists), fc.nat(20), fc.option(fc.constantFrom("first", "site-2"), { nil: undefined }), (g, n, slot) => {
        const kept = { ...g, at: n % g.steps.length, ...(slot !== undefined ? { slot } : {}) };
        expect(parseGuide(JSON.stringify({ ...kept, error: "x", note: "y" }))).toEqual(kept);
      }),
    );
  });
  it("is no guide when it isn't one of the known lists, or its step is out of range", () => {
    expect(parseGuide(undefined)).toBeUndefined();
    expect(parseGuide("{")).toBeUndefined();
    expect(parseGuide(JSON.stringify({ id: "site", steps: [...SITE_STEPS], at: SITE_STEPS.length }))).toBeUndefined();
    expect(parseGuide(JSON.stringify({ id: "site", steps: ["intro", "evil"], at: 0 }))).toBeUndefined();
    expect(parseGuide(JSON.stringify({ id: "site", mode: "share", steps: [...SITE_STEPS], at: 0 }))).toBeUndefined();
    expect(parseGuide(JSON.stringify({ id: "site", steps: [...SITE_STEPS], at: 1, org: "<x>", slot: "Bad!" }))).toEqual({ id: "site", steps: [...SITE_STEPS], at: 1 });
  });
});
