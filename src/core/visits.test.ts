import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import type { CycleEvent } from "./events";
import { seededShuffle } from "./time";
import { deriveVisits, visitedToday } from "./visits";

// Events at fixed UTC times. Tests that cross a day use times 24h apart, so they
// hold in any timezone the suite runs in.
const at = (minutes: number): string => new Date(Date.UTC(2026, 10, 22, 12, 0) + minutes * 60_000).toISOString();
const DAY = 24 * 60;

let n = 0;
const id = () => `e${String(++n).padStart(5, "0")}`;
const started = (itemId: string, m: number, via?: "opened"): CycleEvent =>
  via === undefined ? { id: id(), at: at(m), v: 1, kind: "item-started", itemId } : { id: id(), at: at(m), v: 1, kind: "item-started", itemId, via };
const done = (itemId: string, m: number): CycleEvent => ({ id: id(), at: at(m), v: 1, kind: "item-done", itemId });
const logged = (itemId: string, m: number): CycleEvent => ({
  id: id(),
  at: at(m),
  v: 1,
  kind: "time-logged",
  entryId: id(),
  category: "music",
  itemId,
});
const advanced = (itemId: string, m: number): CycleEvent => ({ id: id(), at: at(m), v: 1, kind: "bv-node-advanced", itemId, nodeId: "n2" });
const retract = (target: CycleEvent, m: number): CycleEvent => ({ id: id(), at: at(m), v: 1, kind: "event-retracted", targetEventId: target.id });

describe("deriveVisits: the rules", () => {
  it("a start then a done the same day is one visit with a range", () => {
    const v = deriveVisits([started("cello", 0), done("cello", 35)]).get("cello");
    expect(v).toEqual([expect.objectContaining({ start: at(0), end: at(35), opened: false })]);
  });

  it("a done with no start before it is a visit whose end is its start", () => {
    const v = deriveVisits([done("cello", 10)]).get("cello");
    expect(v).toEqual([expect.objectContaining({ start: at(10), end: at(10) })]);
  });

  it("opening the page begins a visit marked as opened; a later Start joins it", () => {
    const v = deriveVisits([started("cello", 0, "opened"), started("cello", 5), logged("cello", 40)]).get("cello");
    expect(v).toHaveLength(1);
    expect(v?.[0]).toMatchObject({ start: at(0), end: at(40), opened: true });
    expect(v?.[0]?.eventIds).toHaveLength(3);
  });

  it("a visit with no end shows as its start alone", () => {
    const v = deriveVisits([started("cello", 0)]).get("cello");
    expect(v?.[0]?.end).toBeUndefined();
  });

  it("an open visit never runs into the next day", () => {
    const v = deriveVisits([started("cello", 0), started("cello", DAY), done("cello", DAY + 30)]).get("cello");
    expect(v).toHaveLength(2);
    expect(v?.[0]?.end).toBeUndefined();
    expect(v?.[1]).toMatchObject({ start: at(DAY), end: at(DAY + 30) });
  });

  it("a step advance joins the open visit", () => {
    const v = deriveVisits([started("cello", 0), advanced("cello", 10), done("cello", 20)]).get("cello");
    expect(v).toHaveLength(1);
  });

  it("a retracted done no longer ends the visit", () => {
    const d = done("cello", 30);
    const v = deriveVisits([started("cello", 0), d, retract(d, 31)]).get("cello");
    expect(v).toEqual([expect.objectContaining({ start: at(0) })]);
    expect(v?.[0]?.end).toBeUndefined();
  });

  it("items are kept apart", () => {
    const m = deriveVisits([started("cello", 0), started("piano", 1), done("cello", 30)]);
    expect(m.get("cello")?.[0]?.end).toBe(at(30));
    expect(m.get("piano")?.[0]?.end).toBeUndefined();
  });

  it("events that aren't visits are ignored", () => {
    const m = deriveVisits([{ id: id(), at: at(0), v: 1, kind: "item-held", itemId: "cello" }]);
    expect(m.size).toBe(0);
  });
});

describe("visitedToday", () => {
  it("is true for a visit started today, open or ended, and false otherwise", () => {
    const now = new Date(at(60));
    expect(visitedToday(deriveVisits([started("c", 0), done("c", 10)]).get("c"), now)).toBe(true);
    expect(visitedToday(deriveVisits([started("c", 0)]).get("c"), now)).toBe(true);
    expect(visitedToday(deriveVisits([started("c", -DAY)]).get("c"), now)).toBe(false);
    expect(visitedToday(undefined, now)).toBe(false);
  });
});

// --- properties over generated event sets ----------------------------------

const ITEMS = ["cello", "piano", "drawing"] as const;
const arbEvent = fc
  .record({
    item: fc.constantFrom(...ITEMS),
    // Three days of minutes, so some sets cross a day boundary.
    minute: fc.integer({ min: 0, max: 3 * DAY }),
    kind: fc.constantFrom("start", "open", "done", "log", "advance"),
  })
  .map(({ item, minute, kind }) => {
    switch (kind) {
      case "start":
        return started(item, minute);
      case "open":
        return started(item, minute, "opened");
      case "done":
        return done(item, minute);
      case "log":
        return logged(item, minute);
      case "advance":
        return advanced(item, minute);
    }
  });

describe("deriveVisits: properties", () => {
  it("PROPERTY: every visit event belongs to exactly one visit of its own item", async () => {
    await fc.assert(
      fc.property(fc.array(arbEvent, { maxLength: 40 }), (events) => {
        const m = deriveVisits(events);
        const seen = new Map<string, string>();
        for (const [item, visits] of m) {
          for (const v of visits) {
            expect(v.itemId).toBe(item);
            for (const eid of v.eventIds) {
              expect(seen.has(eid)).toBe(false);
              seen.set(eid, item);
            }
          }
        }
        expect(seen.size).toBe(events.length);
      })
    );
  });

  it("PROPERTY: each item's visits are in order, never overlap, and a range never runs backwards", async () => {
    await fc.assert(
      fc.property(fc.array(arbEvent, { maxLength: 40 }), (events) => {
        for (const visits of deriveVisits(events).values()) {
          visits.forEach((v, i) => {
            if (v.end !== undefined) expect(v.end >= v.start).toBe(true);
            const prev = visits[i - 1];
            if (prev !== undefined) expect(v.start >= (prev.end ?? prev.start)).toBe(true);
          });
        }
      })
    );
  });

  it("PROPERTY: arrival order doesn't matter (sync merges in any order)", async () => {
    await fc.assert(
      fc.property(fc.array(arbEvent, { maxLength: 40 }), fc.integer(), (events, seed) => {
        expect(deriveVisits(seededShuffle(events, seed >>> 0))).toEqual(deriveVisits(events));
      })
    );
  });

  it("PROPERTY: retracting an event removes it from every visit", async () => {
    await fc.assert(
      fc.property(fc.array(arbEvent, { minLength: 1, maxLength: 30 }), fc.nat(), (events, pick) => {
        const target = events[pick % events.length];
        if (target === undefined) return;
        const ids = [...deriveVisits([...events, retract(target, 4 * DAY)]).values()].flat().flatMap((v) => v.eventIds);
        expect(ids).not.toContain(target.id);
      })
    );
  });
});
