// Story T4 (ADR-0033, ADR-0034): item changes in the master log.
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import type { CycleEvent } from "./events";
import { doneEventIds, foldedEntryIds, itemHistory } from "./itemlog";
import { undoDone } from "./donetime";
import { liveEvents, reduce } from "./reduce";
import { historyModel } from "../ui/history";

const NOW = new Date(2026, 11, 13, 12, 0);
let seq = 0;
const base = () => ({ id: `e${String(++seq).padStart(6, "0")}`, at: new Date(NOW.getTime() - 3600_000 + seq * 1000).toISOString(), v: 1 as const });
const added = (id = "a", name = "Plumber"): CycleEvent => ({ ...base(), kind: "item-added", item: { id, name, category: "home", cadence: { kind: "daily" } } });
const done = (id = "a"): CycleEvent => ({ ...base(), kind: "item-done", itemId: id, effectiveDate: "2026-12-13" });
const doneLog = (entryId: string, minutes: number, id = "a"): CycleEvent => ({
  ...base(),
  kind: "time-logged",
  entryId,
  category: "home",
  itemId: id,
  effectiveDate: "2026-12-13",
  minutes,
  via: "done",
});
const retract = (e: CycleEvent): CycleEvent => ({ ...base(), kind: "event-retracted", targetEventId: e.id });
const rows = (events: CycleEvent[]) => itemHistory(events, reduce(events));

describe("itemHistory", () => {
  it("lists each listed change in words, with the previous value", () => {
    const events: CycleEvent[] = [
      added(),
      { ...base(), kind: "item-renamed", itemId: "a", name: "Pay the plumber" },
      { ...base(), kind: "item-recategorized", itemId: "a", category: "money" },
      { ...base(), kind: "cadence-changed", itemId: "a", cadence: { kind: "weekly" } },
      { ...base(), kind: "item-held", itemId: "a" },
      { ...base(), kind: "item-released", itemId: "a" },
      { ...base(), kind: "item-archived", itemId: "a" },
      { ...base(), kind: "item-unarchived", itemId: "a" },
      { ...base(), kind: "item-started", itemId: "a" },
      { ...base(), kind: "dismissed-today", itemId: "a", date: "2026-12-13" },
    ];
    expect(rows(events).map((r) => r.change)).toEqual([
      { kind: "added" },
      { kind: "renamed", from: "Plumber" },
      { kind: "moved", from: "home" },
      { kind: "cadence", from: { kind: "daily" }, to: { kind: "weekly" } },
      { kind: "held" },
      { kind: "released" },
      { kind: "archived" },
      { kind: "unarchived" },
    ]);
    expect(rows(events).every((r) => r.name === "Pay the plumber")).toBe(true);
    // Each row's category is the item's once it happened, so a move shows where it went.
    expect(rows(events).map((r) => r.category)).toEqual(["home", "home", ...Array<string>(6).fill("money")]);
  });

  it("folds a Done's own log into its row, shaped by corrections, and drops it when removed", () => {
    const a = added();
    const d = done();
    const log = doneLog("l1", 5);
    expect(rows([a, d, log]).at(-1)?.change).toEqual({ kind: "done", entryId: "l1", logEventId: log.id, minutes: 5 });
    const fixed: CycleEvent = { ...base(), kind: "log-corrected", targetEntryId: "l1", patch: { minutes: 20 } };
    expect(rows([a, d, log, fixed]).at(-1)?.change).toEqual({ kind: "done", entryId: "l1", logEventId: log.id, minutes: 20, wasMinutes: 5 });
    const removed: CycleEvent = { ...base(), kind: "log-corrected", targetEntryId: "l1", patch: { removed: true } };
    expect(rows([a, d, log, removed]).at(-1)?.change).toEqual({ kind: "done", entryId: "l1", logEventId: log.id });
  });

  it("an undone Done leaves no row (ADR-0033)", () => {
    const a = added();
    const d = done();
    const log = doneLog("l1", 5);
    expect(rows([a, d, log, retract(d), retract(log)]).map((r) => r.change.kind)).toEqual(["added"]);
  });

  it("does not collapse a quick run of changes (ADR-0034)", () => {
    const events: CycleEvent[] = [
      added(),
      { ...base(), kind: "item-renamed", itemId: "a", name: "Plumbr" },
      { ...base(), kind: "item-renamed", itemId: "a", name: "Plumber!" },
    ];
    expect(rows(events).filter((r) => r.change.kind === "renamed")).toHaveLength(2);
  });

  it("property: every row is one live event of a listed kind, and totals don't depend on the filter", async () => {
    const LISTED = new Set(["item-added", "item-renamed", "item-recategorized", "cadence-changed", "item-done", "item-archived", "item-unarchived", "item-held", "item-released"]);
    const step = fc.oneof(
      fc.constant("done" as const),
      fc.constant("doneLog" as const),
      fc.constant("rename" as const),
      fc.constant("archive" as const),
      fc.constant("start" as const),
      fc.constant("log" as const),
      fc.constant("undoLast" as const)
    );
    await fc.assert(
      fc.property(fc.array(step, { maxLength: 14 }), (steps) => {
        const events: CycleEvent[] = [added()];
        let n = 0;
        for (const s of steps) {
          const last = events.at(-1);
          if (s === "done") events.push(done());
          else if (s === "doneLog") events.push(done(), doneLog(`d${String(++n)}`, 5));
          else if (s === "rename") events.push({ ...base(), kind: "item-renamed", itemId: "a", name: `n${String(++n)}` });
          else if (s === "archive") events.push({ ...base(), kind: "item-archived", itemId: "a" });
          else if (s === "start") events.push({ ...base(), kind: "item-started", itemId: "a" });
          else if (s === "log")
            events.push({ ...base(), kind: "time-logged", entryId: `t${String(++n)}`, category: "home", itemId: "a", effectiveDate: "2026-12-13", minutes: 10 });
          else if (last !== undefined) events.push(retract(last));
        }
        const state = reduce(events);
        const list = itemHistory(events, state);
        const live = new Map(liveEvents(events).map((e) => [e.id, e]));
        expect(new Set(list.map((r) => r.eventId)).size).toBe(list.length);
        for (const r of list) expect(LISTED.has(live.get(r.eventId)?.kind ?? "")).toBe(true);
        // Folded logs are real Done logs.
        for (const id of foldedEntryIds(list)) expect(events.some((e) => e.kind === "time-logged" && e.entryId === id && e.via === "done")).toBe(true);
        const sums = (k: "all" | "time" | "items") =>
          historyModel(state, ["home"], "week", "all", NOW, 1, new Map(), true, k, list).buckets;
        expect(sums("items")).toEqual(sums("time"));
        expect(sums("all")).toEqual(sums("time"));
      })
    );
  });
});

// Story T5 (ADR-0047): removing a Done from History, after the fact.
describe("doneEventIds", () => {
  it("is the Done and its own log, or the Done alone, and nothing for other changes", () => {
    const a = added();
    const d1 = done();
    const l1 = doneLog("x1", 5);
    const d2 = done();
    const r = rows([a, d1, l1, d2]);
    const [addedRow, first, second] = r;
    if (addedRow === undefined || first === undefined || second === undefined) throw new Error("rows");
    expect(doneEventIds(first)).toEqual([d1.id, l1.id]);
    expect(doneEventIds(second)).toEqual([d2.id]);
    expect(doneEventIds(addedRow)).toEqual([]);
  });
  it("PROPERTY: removing any one Done folds to the same as never pressing it", async () => {
    await fc.assert(
      fc.property(fc.array(fc.option(fc.integer({ min: 1, max: 90 }), { nil: undefined }), { minLength: 1, maxLength: 5 }), fc.nat(), (logs, pick) => {
        const a = added();
        const dones: CycleEvent[][] = logs.map((m, i) => [done(), ...(m !== undefined ? [doneLog(`x${String(i)}`, m)] : [])]);
        const k = pick % dones.length;
        const all = [a, ...dones.flat()];
        const target = rows(all).filter((r) => r.change.kind === "done")[k];
        if (target === undefined) throw new Error("no row");
        const removed = [...all, ...undoDone(doneEventIds(target)).map((x) => ({ ...base(), ...x }))];
        const without = [a, ...dones.filter((_, i) => i !== k).flat()];
        const strip = (rs: ReturnType<typeof rows>) => rs.map((r) => ({ id: r.eventId, change: r.change }));
        expect(strip(rows(removed))).toEqual(strip(rows(without)));
        expect(reduce(removed).logEntries).toEqual(reduce(without).logEntries);
        expect(liveEvents(removed).map((e) => e.id)).toEqual(liveEvents(without).map((e) => e.id));
      })
    );
  });
});
