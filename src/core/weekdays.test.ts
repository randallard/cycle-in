// Story B6 (ADR-0062): days for a weekly item.
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { cadenceFrom, isDue, isUpcoming, weekDays } from "./cadence";
import type { CycleEvent } from "./events";
import { reduce } from "./reduce";
import { parseCadence } from "./shared";
import { selectOptions } from "./select";
import { dayKey } from "./time";
import type { Cadence, ItemState } from "./types";

/** Monday 2026-12-21 is day 0. */
const on = (n: number, hour = 10): Date => new Date(2026, 11, 21 + n, hour);
const weekendAny: Cadence = { kind: "weekly", days: [6, 0] };
function item(cadence: Cadence, doneOn: readonly number[] = []): ItemState {
  const log: CycleEvent[] = [
    { id: "a", at: "2026-12-01T10:00:00.000Z", v: 1, kind: "item-added", item: { id: "i", name: "Plants", category: "House", cadence } },
    ...doneOn.map((n, k): CycleEvent => ({ id: `d${String(k)}`, at: on(n).toISOString(), v: 1, kind: "item-done", itemId: "i", effectiveDate: dayKey(on(n)) })),
  ];
  const it = reduce(log).items["i"];
  if (it === undefined) throw new Error("no item");
  return it;
}
const shows = (it: ItemState, from: number, to: number): number[] => Array.from({ length: to - from }, (_, k) => from + k).filter((n) => isDue(it, on(n)));

describe("days for a weekly item (ADR-0062)", () => {
  it("Saturday or Sunday: both until it's done, a Tuesday doesn't count, and a missed weekend waits for the next", () => {
    expect(shows(item(weekendAny), 0, 14)).toEqual([5, 6, 12, 13]);
    expect(shows(item(weekendAny, [5]), 0, 14)).toEqual([5, 6, 12, 13].filter((n) => n > 6));
    expect(shows(item(weekendAny, [6]), 7, 14)).toEqual([12, 13]);
    expect(shows(item(weekendAny, [1]), 0, 7)).toEqual([5, 6]);
  });
  it("every one of Mon, Wed and Fri: each by itself", () => {
    const c: Cadence = { kind: "weekly", days: [1, 3, 5], everyDay: true };
    expect(shows(item(c), 0, 7)).toEqual([0, 2, 4]);
    expect(shows(item(c, [0]), 0, 7)).toEqual([2, 4]);
  });
  it("done on its day still counts after being done again on another", () => {
    expect(shows(item({ kind: "weekly", days: [1, 4] }, [0, 2]), 0, 7)).toEqual([]);
  });
  it("a time holds on its days only, and holding it keeps it on every day", () => {
    const it1 = item({ kind: "weekly", days: [6], atTime: { hour: 9, minute: 0 } });
    expect([isUpcoming(it1, on(5, 8)), isDue(it1, on(5, 8)), isDue(it1, on(5, 10)), isUpcoming(it1, on(4, 8))]).toEqual([true, false, true, false]);
    expect(isDue({ ...item(weekendAny), held: true }, on(1))).toBe(true);
  });
  it("isn't on the board on other days, even when the list runs short", () => {
    const state = reduce([{ id: "a", at: "2026-12-01T10:00:00.000Z", v: 1, kind: "item-added", item: { id: "i", name: "Plants", category: "House", cadence: { ...weekendAny, atTime: { hour: 9, minute: 0 } } } }]);
    expect(selectOptions(state, on(3, 8))).toEqual([]);
    expect(selectOptions(state, on(5, 8))).toHaveLength(1);
  });
  it("whatever the days and whenever it's done, it shows exactly when the ADR says", async () => {
    const week = fc.uniqueArray(fc.integer({ min: 0, max: 6 }), { minLength: 1 });
    await fc.assert(
      fc.property(week, fc.boolean(), fc.uniqueArray(fc.nat(20)), fc.nat(20), (days, every, done, today) => {
        const made = cadenceFrom("weekly", undefined, "", "", days, every);
        if (!made.ok) throw new Error("refused");
        const dow = (n: number): number => (n + 1) % 7; // day 0 is a Monday
        const its = days.includes(dow(today));
        const counted = every && days.length > 1 ? done.includes(today) : done.some((d) => days.includes(dow(d)) && Math.floor(d / 7) === Math.floor(today / 7));
        expect(isDue(item(made.cadence, done), on(today))).toBe(its && !counted);
      })
    );
  });
  it("days belong to weekly alone, and what isn't a day is left out", () => {
    expect(cadenceFrom("daily", undefined, "", "", [1, 2], true)).toEqual({ ok: true, cadence: { kind: "daily" } });
    expect(weekDays({ kind: "weekly", days: [0, 6, 6, 9, -1, 1.5] })).toEqual([6, 0]);
    expect(parseCadence(JSON.parse('{"kind":"weekly","days":"sat"}'))).toEqual({ kind: "weekly" });
  });
});
