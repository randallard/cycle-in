// Story B3 (ADR-0026, ADR-0027): a one-off's due date, and where it puts the item on the board.
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { cadenceFrom, dueDate, leadDays } from "./cadence";
import { dueStatus } from "./due";
import type { CycleEvent } from "./events";
import { reduce } from "./reduce";
import { selectOptions } from "./select";
import { dayKey, daysBetween, isDayKey } from "./time";
import type { Cadence } from "./types";

const NOON = new Date(2026, 11, 13, 12, 0); // Sun Dec 13 2026, local
const TODAY = "2026-12-13";
/** The day key `n` days from TODAY (negative for earlier). */
const day = (n: number): string => dayKey(new Date(2026, 11, 13 + n, 12, 0));

let seq = 0;
const ev = () => {
  seq++;
  return { id: `e${String(seq).padStart(5, "0")}`, at: new Date(Date.UTC(2026, 10, 1) + seq * 1000).toISOString(), v: 1 as const };
};
const add = (id: string, cadence: Cadence, category = "home"): CycleEvent => ({
  ...ev(),
  kind: "item-added",
  item: { id, name: id, category, cadence },
});
const done = (itemId: string): CycleEvent => ({ ...ev(), kind: "item-done", itemId, effectiveDate: TODAY });
const archive = (itemId: string): CycleEvent => ({ ...ev(), kind: "item-archived", itemId });
const oneOff = (due?: string, lead?: number): Cadence => ({
  kind: "one-off",
  ...(due !== undefined ? { due } : {}),
  ...(lead !== undefined ? { leadDays: lead } : {}),
});

describe("time: day keys", () => {
  it("isDayKey accepts real days only", () => {
    expect(isDayKey("2026-12-13")).toBe(true);
    expect(isDayKey("2026-02-30")).toBe(false);
    expect(isDayKey("2026-2-3")).toBe(false);
    expect(isDayKey("soon")).toBe(false);
  });
  it("PROPERTY: daysBetween counts whole calendar days, across DST changes", async () => {
    await fc.assert(
      fc.property(fc.integer({ min: -400, max: 400 }), (n) => {
        expect(daysBetween(TODAY, day(n))).toBe(n);
      })
    );
  });
});

describe("dueDate and cadenceFrom (ADR-0026)", () => {
  it("only a one-off has a due date, and only a real day counts", () => {
    expect(dueDate({ kind: "one-off", due: "2026-12-20" })).toBe("2026-12-20");
    expect(dueDate({ kind: "daily", due: "2026-12-20" })).toBeUndefined();
    expect(dueDate({ kind: "one-off", due: "2026-13-01" })).toBeUndefined();
    expect(dueDate({ kind: "one-off" })).toBeUndefined();
  });
  it("the forms' rules: blank is no date; a date needs a one-off and a real day", () => {
    expect(cadenceFrom("one-off", undefined, " ")).toEqual({ ok: true, cadence: { kind: "one-off" } });
    expect(cadenceFrom("one-off", undefined, "2026-12-20")).toEqual({
      ok: true,
      cadence: { kind: "one-off", due: "2026-12-20" },
    });
    expect(cadenceFrom("weekly", undefined, "2026-12-20")).toEqual({ ok: false, reason: "due-needs-one-off" });
    expect(cadenceFrom("one-off", undefined, "2026-02-30")).toEqual({ ok: false, reason: "due-not-a-day" });
  });
  it("an item's own lead time: whole days from 0 to a year, and only with a due date", () => {
    expect(cadenceFrom("one-off", undefined, "2026-12-20", "10")).toEqual({
      ok: true,
      cadence: { kind: "one-off", due: "2026-12-20", leadDays: 10 },
    });
    expect(cadenceFrom("one-off", undefined, "2026-12-20", "0")).toMatchObject({ ok: true, cadence: { leadDays: 0 } });
    expect(cadenceFrom("one-off", undefined, "", "5")).toEqual({ ok: false, reason: "lead-needs-due" });
    for (const bad of ["-1", "2.5", "366", "soon", "1e2"]) {
      expect(cadenceFrom("one-off", undefined, "2026-12-20", bad)).toEqual({ ok: false, reason: "lead-not-days" });
    }
    expect(leadDays({ kind: "one-off", leadDays: 5 })).toBeUndefined(); // no due date
    expect(leadDays({ kind: "one-off", due: "2026-12-20", leadDays: -2 })).toBeUndefined(); // merged in, not valid
  });
  it("PROPERTY: whatever cadenceFrom accepts, dueDate reads back", async () => {
    await fc.assert(
      fc.property(
        fc.constantFrom<Cadence["kind"]>("daily", "weekly", "monthly", "one-off"),
        fc.oneof(fc.constant(""), fc.integer({ min: -60, max: 60 }).map(day), fc.string({ maxLength: 12 })),
        (kind, text) => {
          const r = cadenceFrom(kind, undefined, text);
          if (!r.ok) return;
          expect(dueDate(r.cadence)).toBe(text.trim() === "" ? undefined : text.trim());
        }
      )
    );
  });
});

describe("dueStatus (ADR-0027)", () => {
  const status = (events: CycleEvent[], id: string, soon = 3) => {
    const item = reduce(events).items[id];
    if (item === undefined) throw new Error(`no item ${id}`);
    return dueStatus(item, NOON, soon);
  };
  it("names each stage against the window", () => {
    expect(status([add("a", oneOff(day(-2)))], "a")).toEqual({ kind: "overdue", due: day(-2), days: 2 });
    expect(status([add("a", oneOff(TODAY))], "a")).toEqual({ kind: "soon", due: TODAY, days: 0 });
    expect(status([add("a", oneOff(day(3)))], "a")).toEqual({ kind: "soon", due: day(3), days: 3 });
    expect(status([add("a", oneOff(day(4)))], "a")).toEqual({ kind: "later", due: day(4), days: 4 });
    expect(status([add("a", oneOff())], "a")).toEqual({ kind: "none" });
  });
  it("an item's own lead time overrides the default, either way", () => {
    expect(status([add("a", oneOff(day(10), 14))], "a").kind).toBe("soon");
    expect(status([add("a", oneOff(day(2), 0))], "a").kind).toBe("later");
    expect(status([add("a", oneOff(TODAY, 0))], "a").kind).toBe("soon");
    expect(status([add("a", oneOff(day(-1), 0))], "a").kind).toBe("overdue");
  });
  it("done or archived clears it", () => {
    expect(status([add("a", oneOff(day(-2))), done("a")], "a")).toEqual({ kind: "none" });
    expect(status([add("a", oneOff(day(1))), archive("a")], "a")).toEqual({ kind: "none" });
  });
  it("a cadence change moves or clears the date", () => {
    const a = add("a", oneOff(day(10)));
    const moved: CycleEvent = { ...ev(), kind: "cadence-changed", itemId: "a", cadence: oneOff(day(1)) };
    const cleared: CycleEvent = { ...ev(), kind: "cadence-changed", itemId: "a", cadence: oneOff() };
    expect(status([a, moved], "a").kind).toBe("soon");
    expect(status([a, moved, cleared], "a").kind).toBe("none");
  });
});

describe("selectOptions with due dates (ADR-0027)", () => {
  it("overdue, then due soon by date, lead ordinary due items; later ones don't", () => {
    const events = [
      add("daily-1", { kind: "daily" }),
      add("daily-2", { kind: "daily" }, "music"),
      add("far", oneOff(day(20))),
      add("soon-2", oneOff(day(2))),
      add("today", oneOff(TODAY)),
      add("late", oneOff(day(-1))),
    ];
    const out = selectOptions(reduce(events), NOON);
    expect(out.slice(0, 3).map((e) => [e.item.id, e.reason])).toEqual([
      ["late", "overdue"],
      ["today", "due-soon"],
      ["soon-2", "due-soon"],
    ]);
    expect(out.find((e) => e.item.id === "late")?.orange).toBe(true);
    expect(out.find((e) => e.item.id === "far")?.reason).toBe("due");
  });

  it("the window comes from config", () => {
    const s = reduce([add("in-five", oneOff(day(5)))]);
    expect(selectOptions(s, NOON).find((e) => e.item.id === "in-five")?.reason).toBe("due");
    expect(selectOptions(s, NOON, { dueSoonDays: 7 }).find((e) => e.item.id === "in-five")?.reason).toBe("due-soon");
  });

  it("PROPERTY: overdue before due-soon (by each item's own lead time, else the default) before the rest, each by date; done and archived never show", async () => {
    await fc.assert(
      fc.property(
        fc.array(
          fc.record({
            offset: fc.option(fc.integer({ min: -10, max: 10 }), { nil: undefined }),
            lead: fc.option(fc.integer({ min: 0, max: 8 }), { nil: undefined }),
            done: fc.boolean(),
            archived: fc.boolean(),
            daily: fc.boolean(),
          }),
          { maxLength: 14 }
        ),
        fc.integer({ min: 0, max: 5 }),
        (specs, soonDays) => {
          const events: CycleEvent[] = [];
          specs.forEach((sp, i) => {
            const id = `i${String(i).padStart(2, "0")}`;
            events.push(add(id, sp.daily ? { kind: "daily" } : oneOff(sp.offset !== undefined ? day(sp.offset) : undefined, sp.offset !== undefined ? sp.lead : undefined), `c${String(i % 3)}`));
            if (sp.done) events.push(done(id));
            if (sp.archived) events.push(archive(id));
          });
          const out = selectOptions(reduce(events), NOON, { maxOptions: 20, dueSoonDays: soonDays });
          const rank = (r: string) => (r === "overdue" ? 0 : r === "due-soon" ? 1 : 2);
          for (let i = 1; i < out.length; i++) {
            const a = out[i - 1];
            const b = out[i];
            if (a === undefined || b === undefined) continue;
            expect(rank(a.reason)).toBeLessThanOrEqual(rank(b.reason));
            if (rank(a.reason) === rank(b.reason) && rank(a.reason) < 2) {
              expect((dueDate(a.item.cadence) ?? "") <= (dueDate(b.item.cadence) ?? "")).toBe(true);
            }
          }
          specs.forEach((sp, i) => {
            const id = `i${String(i).padStart(2, "0")}`;
            const e = out.find((x) => x.item.id === id);
            if (sp.archived || (!sp.daily && sp.done)) expect(e).toBeUndefined();
            if (e === undefined || sp.daily || sp.offset === undefined) return;
            const lead = sp.lead ?? soonDays;
            const expected = sp.offset < 0 ? "overdue" : sp.offset <= lead ? "due-soon" : "due";
            expect(e.reason).toBe(expected);
            expect(e.orange).toBe(sp.offset < 0);
          });
        }
      )
    );
  });
});
