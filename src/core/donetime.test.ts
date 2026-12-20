// Story T1 (ADR-0028): how much time a Done logs.
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { DONE_AMOUNTS, doneChoices, doneOnDay, minutesLogged, plainDoneMinutes, sinceStartMinutes, undoDone } from "./donetime";
import type { CycleEvent } from "./events";
import { reduce } from "./reduce";
import { minutesByCategory } from "./rollup";
import { deriveVisits } from "./visits";

const NOON = new Date(2026, 11, 13, 12, 0);
const TODAY = "2026-12-13";
/** ISO time `m` minutes from local noon today. */
const at = (m: number): string => new Date(NOON.getTime() + m * 60_000).toISOString();

let seq = 0;
const base = (m: number) => ({ id: `e${String(++seq).padStart(5, "0")}`, at: at(m), v: 1 as const });
const added: CycleEvent = { ...base(-600), kind: "item-added", item: { id: "plants", name: "plants", category: "home", cadence: { kind: "daily" } } };
const started = (m: number, opened = false): CycleEvent =>
  opened ? { ...base(m), kind: "item-started", itemId: "plants", via: "opened" } : { ...base(m), kind: "item-started", itemId: "plants" };
const done = (m: number): CycleEvent => ({ ...base(m), kind: "item-done", itemId: "plants", effectiveDate: TODAY });
const logged = (m: number, minutes: number, via?: "done"): CycleEvent => ({
  ...base(m),
  kind: "time-logged",
  entryId: `l${String(seq)}`,
  category: "home",
  itemId: "plants",
  effectiveDate: TODAY,
  minutes,
  ...(via !== undefined ? { via } : {}),
});

describe("plainDoneMinutes", () => {
  it("logs the default when nothing is logged that day", () => {
    expect(plainDoneMinutes(reduce([added]).logEntries, "plants", TODAY, 5)).toBe(5);
  });
  it("logs nothing more when the item already has minutes that day", () => {
    expect(plainDoneMinutes(reduce([added, logged(-30, 20)]).logEntries, "plants", TODAY, 5)).toBeUndefined();
  });
  it("ignores other days and other items", () => {
    const yesterday: CycleEvent = { ...base(-1500), kind: "time-logged", entryId: "y", category: "home", itemId: "plants", effectiveDate: "2026-12-12", minutes: 30 };
    const other: CycleEvent = { ...base(-20), kind: "time-logged", entryId: "o", category: "home", itemId: "other", effectiveDate: TODAY, minutes: 30 };
    expect(plainDoneMinutes(reduce([added, yesterday, other]).logEntries, "plants", TODAY, 5)).toBe(5);
  });
  it("after a Start, logs the time since it, whatever else is logged that day (ADR-0045)", () => {
    expect(plainDoneMinutes(reduce([added]).logEntries, "plants", TODAY, 5, 35)).toBe(35);
    expect(plainDoneMinutes(reduce([added, logged(-300, 20)]).logEntries, "plants", TODAY, 5, 35)).toBe(35);
    expect(plainDoneMinutes(reduce([added]).logEntries, "plants", TODAY, 0, 1)).toBe(1);
  });
  it("PROPERTY: it's the default exactly when nothing is logged against the item that day", async () => {
    await fc.assert(
      fc.property(fc.array(fc.integer({ min: 0, max: 90 }), { maxLength: 4 }), fc.integer({ min: 1, max: 30 }), (logs, d) => {
        const entries = reduce([added, ...logs.map((m, i) => logged(-100 + i, m))]).logEntries;
        const got = plainDoneMinutes(entries, "plants", TODAY, d);
        expect(got).toBe(minutesLogged(entries, "plants", TODAY) > 0 ? undefined : d);
      })
    );
  });
});

describe("sinceStartMinutes", () => {
  const since = (events: CycleEvent[], cap = 180) => sinceStartMinutes(events, "plants", NOON, cap);
  it("counts from an explicit Start today", () => {
    expect(since([added, started(-25)])).toBe(25);
    expect(since([added, started(0)])).toBe(1);
  });
  it("doesn't count opening the page as a Start", () => {
    expect(since([added, started(-25, true)])).toBeUndefined();
  });
  it("a Done or a log closes the Start", () => {
    expect(since([added, started(-40), done(-30)])).toBeUndefined();
    expect(since([added, started(-40), logged(-30, 10)])).toBeUndefined();
    expect(since([added, started(-40), done(-30), started(-10)])).toBe(10);
  });
  it("isn't offered past the cap, or from another day", () => {
    expect(since([added, started(-181)])).toBeUndefined();
    expect(since([added, started(-180)])).toBe(180);
    expect(since([added, started(-13 * 60)])).toBeUndefined(); // 11 pm yesterday
  });
  it("PROPERTY: when offered, it's between 1 and the cap", async () => {
    await fc.assert(
      fc.property(fc.integer({ min: -700, max: 0 }), fc.integer({ min: 1, max: 300 }), (m, cap) => {
        const got = since([added, started(m)], cap);
        if (got !== undefined) {
          expect(got).toBeGreaterThanOrEqual(1);
          expect(got).toBeLessThanOrEqual(cap);
        }
      })
    );
  });
});

describe("doneChoices", () => {
  it("since Start first when there is one, then the amounts, no time, other", () => {
    expect(doneChoices(25).map((c) => c.kind)).toEqual(["since-start", ...DONE_AMOUNTS.map(() => "amount"), "none", "other"]);
    expect(doneChoices(undefined)[0]).toEqual({ kind: "amount", minutes: 5 });
  });
});

describe("a Done's log (ADR-0028)", () => {
  it("counts toward the category", () => {
    const s = reduce([added, done(-1), logged(-1, 5, "done")]);
    expect(minutesByCategory(s.logEntries, "day", NOON)["home"]).toBe(5);
  });
  it("PROPERTY: isn't a visit of its own; visits are the same with or without it", async () => {
    await fc.assert(
      fc.property(
        fc.array(fc.record({ m: fc.integer({ min: -600, max: 0 }), kind: fc.constantFrom("start", "done", "log") }), { maxLength: 8 }),
        (steps) => {
          const sorted = [...steps].sort((a, b) => a.m - b.m);
          const plain: CycleEvent[] = [added];
          const withDoneLogs: CycleEvent[] = [added];
          for (const st of sorted) {
            const e = st.kind === "start" ? started(st.m) : st.kind === "done" ? done(st.m) : logged(st.m, 10);
            plain.push(e);
            withDoneLogs.push(e);
            if (st.kind === "done") withDoneLogs.push(logged(st.m, 5, "done"));
          }
          const strip = (evs: CycleEvent[]) => (deriveVisits(evs).get("plants") ?? []).map((v) => ({ ...v, eventIds: [] }));
          expect(strip(withDoneLogs)).toEqual(strip(plain));
        }
      )
    );
  });
});

describe("undoDone (story T3, ADR-0030)", () => {
  const retract = (written: CycleEvent[], m: number): CycleEvent[] =>
    undoDone(written.map((e) => e.id)).map((r, i) => ({ ...base(m + i * 0.01), ...r }));

  it("retracts exactly the events it's given", () => {
    expect(undoDone(["a", "b"])).toEqual([
      { kind: "event-retracted", targetEventId: "a" },
      { kind: "event-retracted", targetEventId: "b" },
    ]);
  });

  it("puts the item back where it was, and takes the minutes back", () => {
    const before = [added, started(-20)];
    const written = [done(0), logged(0.5, 5, "done")];
    const after = [...before, ...written, ...retract(written, 1)];
    expect(reduce(after)).toEqual(reduce(before));
    expect(sinceStartMinutes(after, "plants", NOON, 180)).toBe(sinceStartMinutes(before, "plants", NOON, 180));
  });

  it("property: a Done then its Undo folds to the same items, sums and visits as no Done", async () => {
    const step = fc.oneof(
      fc.record({ k: fc.constant("start" as const) }),
      fc.record({ k: fc.constant("open" as const) }),
      fc.record({ k: fc.constant("log" as const), min: fc.integer({ min: 1, max: 120 }) }),
      fc.record({ k: fc.constant("done" as const) })
    );
    await fc.assert(
      fc.property(fc.array(step, { maxLength: 8 }), fc.option(fc.integer({ min: 1, max: 60 }), { nil: undefined }), (steps, minutes) => {
        let m = -300;
        const before: CycleEvent[] = [added];
        for (const s of steps) {
          m += 10;
          before.push(
            s.k === "start" ? started(m) : s.k === "open" ? started(m, true) : s.k === "log" ? logged(m, s.min) : done(m)
          );
        }
        const written: CycleEvent[] = [done(m + 5), ...(minutes !== undefined ? [logged(m + 5.5, minutes, "done")] : [])];
        const after = [...before, ...written, ...retract(written, m + 6)];
        const now = new Date(NOON.getTime() + (m + 7) * 60_000);
        expect(reduce(after)).toEqual(reduce(before));
        expect(minutesByCategory(reduce(after).logEntries, "day", now)).toEqual(minutesByCategory(reduce(before).logEntries, "day", now));
        expect(deriveVisits(after)).toEqual(deriveVisits(before));
        expect(sinceStartMinutes(after, "plants", now, 180)).toBe(sinceStartMinutes(before, "plants", now, 180));
      })
    );
  });
});

// Story T6: the focus page keeps today's done items.
describe("doneOnDay", () => {
  it("lists the category's items done that day, with their minutes, and nothing else", () => {
    const other: CycleEvent = { ...base(-590), kind: "item-added", item: { id: "dog", name: "dog", category: "farm", cadence: { kind: "daily" } } };
    const events = [added, other, done(0), logged(1, 5, "done"), logged(2, 10)];
    expect(doneOnDay(reduce(events), "home", TODAY)).toEqual([{ itemId: "plants", name: "plants", minutes: 15 }]);
    expect(doneOnDay(reduce(events), "farm", TODAY)).toEqual([]);
    expect(doneOnDay(reduce(events), "home", "2026-12-14")).toEqual([]);
  });
  it("leaves out an undone Done and an archived item", () => {
    const d = done(0);
    expect(doneOnDay(reduce([added, d, { ...base(1), kind: "event-retracted", targetEventId: d.id }]), "home", TODAY)).toEqual([]);
    expect(doneOnDay(reduce([added, done(0), { ...base(1), kind: "item-archived", itemId: "plants" }]), "home", TODAY)).toEqual([]);
  });
});
