// Story T2 (ADR-0029): correcting and removing a log entry.
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import type { CycleEvent } from "./events";
import { reduce } from "./reduce";
import { minutesByCategory } from "./rollup";

const NOW = new Date(2026, 11, 13, 12, 0);
let seq = 0;
const base = () => ({ id: `e${String(++seq).padStart(6, "0")}`, at: new Date(NOW.getTime() + seq * 1000).toISOString(), v: 1 as const });
const log = (entryId: string, minutes: number, day = "2026-12-13", category = "home"): CycleEvent => ({
  ...base(),
  kind: "time-logged",
  entryId,
  category,
  effectiveDate: day,
  minutes,
});
const fix = (entryId: string, patch: Extract<CycleEvent, { kind: "log-corrected" }>["patch"]): CycleEvent => ({
  ...base(),
  kind: "log-corrected",
  targetEntryId: entryId,
  patch,
});
const sums = (events: CycleEvent[]) => minutesByCategory(reduce(events).logEntries, "month", NOW);

describe("corrections keep a trail (ADR-0029)", () => {
  it("3h00 corrected to 1h00 reads 1h00 (was 3h00), and counts 1h00", () => {
    const s = reduce([log("a", 180), fix("a", { minutes: 60 })]);
    expect(s.logEntries[0]).toMatchObject({ minutes: 60, was: { minutes: 180 } });
    expect(minutesByCategory(s.logEntries, "day", NOW)).toEqual({ home: 60 });
  });
  it("keeps the first value replaced, and drops the trail when corrected back", () => {
    expect(reduce([log("a", 180), fix("a", { minutes: 60 }), fix("a", { minutes: 90 })]).logEntries[0]?.was).toEqual({ minutes: 180 });
    expect(reduce([log("a", 180), fix("a", { minutes: 60 }), fix("a", { minutes: 180 })]).logEntries[0]?.was).toBeUndefined();
  });
  it("a day or category change leaves its own trail", () => {
    const e = reduce([log("a", 30), fix("a", { effectiveDate: "2026-12-12", category: "music" })]).logEntries[0];
    expect(e?.was).toEqual({ effectiveDay: "2026-12-13", category: "home" });
  });
  it("a patch that changes nothing leaves no trail", () => {
    expect(reduce([log("a", 30), fix("a", { minutes: 30 })]).logEntries[0]?.was).toBeUndefined();
  });
});

describe("removing an entry (ADR-0029)", () => {
  it("moves it to removedEntries, out of every sum, and Put back returns it", () => {
    const removed = reduce([log("a", 180), log("b", 20), fix("a", { removed: true })]);
    expect(removed.logEntries.map((e) => e.id)).toEqual(["b"]);
    expect(removed.removedEntries.map((e) => e.id)).toEqual(["a"]);
    expect(minutesByCategory(removed.logEntries, "day", NOW)).toEqual({ home: 20 });
    const back = reduce([log("a", 180), log("b", 20), fix("a", { removed: true }), fix("a", { removed: false })]);
    expect(back.removedEntries).toEqual([]);
    expect(minutesByCategory(back.logEntries, "day", NOW)).toEqual({ home: 200 });
  });

  it("property: the sums after corrections equal the sums of a log written with the final values", async () => {
    const entry = fc.record({ minutes: fc.integer({ min: 1, max: 600 }), day: fc.integer({ min: 1, max: 13 }), cat: fc.constantFrom("home", "music") });
    const patch = fc.record(
      {
        minutes: fc.integer({ min: 1, max: 600 }),
        day: fc.integer({ min: 1, max: 13 }),
        cat: fc.constantFrom("home", "music"),
        removed: fc.boolean(),
      },
      { requiredKeys: [] }
    );
    const dayOf = (d: number) => `2026-12-${String(d).padStart(2, "0")}`;
    await fc.assert(
      fc.property(fc.array(entry, { minLength: 1, maxLength: 6 }), fc.array(fc.tuple(fc.nat(), patch), { maxLength: 10 }), (entries, patches) => {
        const events: CycleEvent[] = entries.map((e, i) => log(`x${String(i)}`, e.minutes, dayOf(e.day), e.cat));
        const final = entries.map((e) => ({ ...e, removed: false }));
        for (const [n, p] of patches) {
          const i = n % entries.length;
          const f = final[i];
          if (f === undefined) continue;
          events.push(
            fix(`x${String(i)}`, {
              ...(p.minutes !== undefined ? { minutes: p.minutes } : {}),
              ...(p.day !== undefined ? { effectiveDate: dayOf(p.day) } : {}),
              ...(p.cat !== undefined ? { category: p.cat } : {}),
              ...(p.removed !== undefined ? { removed: p.removed } : {}),
            })
          );
          if (p.minutes !== undefined) f.minutes = p.minutes;
          if (p.day !== undefined) f.day = p.day;
          if (p.cat !== undefined) f.cat = p.cat;
          if (p.removed !== undefined) f.removed = p.removed;
        }
        const written = final.flatMap((f, i) => (f.removed ? [] : [log(`y${String(i)}`, f.minutes, dayOf(f.day), f.cat)]));
        expect(sums(events)).toEqual(sums(written));
        const s = reduce(events);
        expect(s.logEntries.length + s.removedEntries.length).toBe(entries.length);
      })
    );
  });
});
