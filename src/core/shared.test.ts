// Story S2 (ADR-0058, ADR-0059): items shared with someone else.
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { CycleEvent } from "./events";
import { reduce } from "./reduce";
import { minutesByCategoryTree } from "./rollup";
import { outgoing, parseShared, receive, shareFollowUps, type Person } from "./shared";
import type { Cadence } from "./types";

const ryan: Person = { id: "p-ryan", name: "Ryan" };
const sam: Person = { id: "p-sam", name: "Sam" };
const at = (n: number): string => new Date(Date.UTC(2026, 11, 1, 18, n)).toISOString();
const daily: Cadence = { kind: "daily" };
const weekly: Cadence = { kind: "weekly", days: [6, 0] };
const DAYS = ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"] as const;

const added = (n: number, item: string, name: string, category: string, who = "r"): CycleEvent => ({
  id: `${who}-add-${item}`, at: at(n), v: 1, kind: "item-added", item: { id: item, name, category, cadence: daily },
});
const share = (n: number, item: string, name: string, who = "r", lastDoneDay?: string): CycleEvent => ({
  id: `${who}-share-${item}`, at: at(n), v: 1, kind: "item-shared", itemId: item, name, cadence: daily, ...(lastDoneDay !== undefined ? { lastDoneDay } : {}),
});
const done = (n: number, item: string, day: string, who = "r"): CycleEvent => ({
  id: `${who}-${String(n)}`, at: at(n), v: 1, kind: "item-done", itemId: item, effectiveDate: day,
});
const log = (n: number, item: string, minutes: number, notes: string, who = "r"): CycleEvent => ({
  id: `${who}-${String(n)}`, at: at(n), v: 1, kind: "time-logged", entryId: `${who}-entry-${String(n)}`, itemId: item,
  category: "SECRET-CATEGORY", tags: ["SECRET-TAG"], link: "https://example.com/SECRET-LINK", minutes, notes, effectiveDate: DAYS[0],
});
const undo = (n: number, target: string, who = "r"): CycleEvent => ({ id: `${who}-${String(n)}`, at: at(n), v: 1, kind: "event-retracted", targetEventId: target });

/** Both logs after each has had everything the other says. */
function exchange(a: CycleEvent[], b: CycleEvent[]): [CycleEvent[], CycleEvent[]] {
  return [[...a, ...receive(a, outgoing(b, sam))], [...b, ...receive(b, outgoing(a, ryan))]];
}
/** What Ryan has once an item was done, then shared; and Sam once it's accepted. */
const ryans: CycleEvent[] = [added(0, "dishes", "Dishes", "House"), done(1, "dishes", DAYS[0]), share(2, "dishes", "Dishes", "r", DAYS[0])];
const sams: CycleEvent[] = [added(3, "dishes", "Dishes", "Chores", "s"), share(3, "dishes", "Dishes", "s")];

describe("sharing an item (ADR-0059)", () => {
  it("offers it with its name, how often, and when it was last done; an answer ends the offer", () => {
    const got = receive([], outgoing(ryans, ryan));
    expect(reduce(got).sharedOffers).toEqual([{ itemId: "dishes", by: ryan, at: at(2), name: "Dishes", cadence: daily, lastDoneDay: DAYS[0] }]);
    expect(reduce(got).items).toEqual({});
    const no: CycleEvent = { id: "no", at: at(4), v: 1, kind: "share-declined", itemId: "dishes" };
    expect(reduce([...got, no]).sharedOffers).toEqual([]);
    const yes = reduce([...got, ...sams]);
    expect(yes.sharedOffers).toEqual([]);
    expect(yes.items["dishes"]).toMatchObject({ category: "Chores", shared: true, lastDoneDay: DAYS[0], lastDoneBy: ryan });
  });

  it("an item you already have is offered too, and nothing of theirs touches it until you say yes, or after you stop", () => {
    const own = [added(0, "dishes", "My dishes", "Kitchen", "s")];
    const theirs = [...ryans, done(5, "dishes", DAYS[3])];
    const got = [...own, ...receive(own, outgoing(theirs, ryan))];
    expect(reduce(got).sharedOffers).toMatchObject([{ itemId: "dishes", name: "Dishes", have: true }]);
    expect(reduce(got).items["dishes"]).toEqual(reduce(own).items["dishes"]);
    expect(reduce(got).sharedCheckins).toEqual([]);
    const yes = [...got, share(6, "dishes", "Dishes", "s")];
    expect(reduce(yes).sharedOffers).toEqual([]);
    expect(reduce(yes).items["dishes"]).toMatchObject({ category: "Kitchen", shared: true, lastDoneDay: DAYS[3], lastDoneBy: ryan });
    const stop: CycleEvent = { id: "s-stop", at: at(7), v: 1, kind: "item-unshared", itemId: "dishes" };
    const rename: CycleEvent = { id: "r-8", at: at(8), v: 1, kind: "item-renamed", itemId: "dishes", name: "Later" };
    const after = [...yes, stop, ...receive(yes, outgoing([...theirs, rename], ryan))];
    expect(reduce(after).sharedOffers).toEqual([]);
    expect(reduce(after).items["dishes"]).toMatchObject({ name: "My dishes", lastDoneDay: DAYS[3] });
  });

  it("an offer taken back, by stopping or undoing it, is gone", () => {
    const stop: CycleEvent = { id: "r-stop", at: at(5), v: 1, kind: "item-unshared", itemId: "dishes" };
    for (const e of [stop, undo(5, "r-share-dishes")]) {
      const first = receive([], outgoing(ryans, ryan));
      const then = [...first, ...receive(first, outgoing([...ryans, e], ryan))];
      expect(reduce(then).sharedOffers).toEqual([]);
    }
  });

  it("done by one is done for both, with who; undone, it isn't", () => {
    const s = [...sams, done(6, "dishes", DAYS[2], "s")];
    const [r] = exchange(ryans, s);
    expect(reduce(r).items["dishes"]).toMatchObject({ lastDoneDay: DAYS[2], lastDoneBy: sam });
    const after = [...r, ...receive(r, outgoing([...s, undo(7, "s-6", "s")], sam))];
    expect(reduce(after).items["dishes"]?.lastDoneDay).toBe(DAYS[0]);
    expect(reduce(after).items["dishes"]?.lastDoneBy).toBeUndefined();
    expect(reduce(after).sharedCheckins).toEqual([]);
  });

  it("nobody can undo what the other did", () => {
    const [r] = exchange(ryans, [...sams, done(6, "dishes", DAYS[2], "s")]);
    const forged = { id: "x", at: at(8), itemId: "dishes", by: { id: "p-else", name: "Else" }, fact: { kind: "undo", target: "s-6" } };
    expect(reduce([...r, ...receive(r, [forged])]).items["dishes"]?.lastDoneDay).toBe(DAYS[2]);
  });

  it("their time and notes are shown under their name, corrected as they correct it, and never in your balance", () => {
    const s = [...sams, log(6, "dishes", 40, "used the new brush", "s")];
    const [r] = exchange(ryans, s);
    const state = reduce(r);
    expect(state.sharedCheckins).toEqual([{ id: "s-6", itemId: "dishes", by: sam, at: at(6), day: DAYS[0], done: false, minutes: 40, notes: "used the new brush" }]);
    expect(state.logEntries).toEqual([]);
    expect(Object.values(minutesByCategoryTree(state.logEntries, state.categories, "month", new Date(at(9)))).every((m) => m === 0)).toBe(true);
    const fix: CycleEvent = { id: "s-7", at: at(7), v: 1, kind: "log-corrected", targetEntryId: "s-entry-6", patch: { minutes: 15 } };
    const gone: CycleEvent = { id: "s-8", at: at(8), v: 1, kind: "log-corrected", targetEntryId: "s-entry-6", patch: { removed: true } };
    expect(reduce([...r, ...receive(r, outgoing([...s, fix], sam))]).sharedCheckins[0]?.minutes).toBe(15);
    expect(reduce([...r, ...receive(r, outgoing([...s, fix, gone], sam))]).sharedCheckins).toEqual([]);
  });

  it("nothing from before it was shared goes, nor after it ended", () => {
    const before = log(1, "dishes", 5, "BEFORE");
    const stop: CycleEvent = { id: "r-stop", at: at(5), v: 1, kind: "item-unshared", itemId: "dishes" };
    const fixBefore: CycleEvent = { id: "r-4", at: at(4), v: 1, kind: "log-corrected", targetEntryId: "r-entry-1", patch: { notes: "BEFORE, FIXED" } };
    const sent = outgoing([...ryans, before, fixBefore, stop, log(6, "dishes", 5, "AFTER")], ryan);
    expect(sent.map((s) => s.fact.kind)).toEqual(["offer", "stop"]);
  });

  it("what was taken back isn't sent, only that it was", () => {
    const sent = outgoing([...ryans, log(5, "dishes", 5, "OOPS"), undo(6, "r-5")], ryan);
    expect(JSON.stringify(sent)).not.toContain("OOPS");
    expect(sent.at(-1)?.fact).toEqual({ kind: "undo", target: "r-5" });
  });

  it("receiving the same again, or your own back, adds nothing", () => {
    const [r] = exchange(ryans, [...sams, done(6, "dishes", DAYS[2], "s")]);
    expect(receive(r, outgoing([...sams, done(6, "dishes", DAYS[2], "s")], sam))).toEqual([]);
    expect(receive(ryans, outgoing(ryans, ryan))).toEqual([]);
  });
});

/** Anything either person might do on the shared item once both have it. */
const step = fc.record({
  who: fc.constantFrom("r", "s"),
  what: fc.oneof(
    fc.record({ k: fc.constant("done" as const), day: fc.constantFrom(...DAYS) }),
    fc.record({ k: fc.constant("log" as const), minutes: fc.nat(300) }),
    fc.record({ k: fc.constant("rename" as const), name: fc.constantFrom("Dishes", "Wash up", "Pots") }),
    fc.record({ k: fc.constant("cadence" as const), cadence: fc.constantFrom(daily, weekly) }),
    fc.record({ k: fc.constant("howto" as const), text: fc.constantFrom("Hot water", "Rinse first", "") }),
    fc.record({ k: fc.constant("undo" as const), back: fc.nat(12) })
  ),
});
function play(steps: readonly { who: string; what: { k: string; day?: string; minutes?: number; name?: string; cadence?: Cadence; text?: string; back?: number } }[]): [CycleEvent[], CycleEvent[]] {
  const logs: Record<string, CycleEvent[]> = { r: [...ryans], s: [...sams] };
  const made: Record<string, string[]> = { r: [], s: [] };
  steps.forEach(({ who, what }, i) => {
    const n = 10 + i;
    const own = made[who] ?? [];
    const base = { id: `${who}-${String(n)}`, at: at(n), v: 1 as const };
    const target = own[own.length - 1 - (what.back ?? 0)];
    const e: CycleEvent | undefined =
      what.day !== undefined ? done(n, "dishes", what.day, who)
      : what.minutes !== undefined ? log(n, "dishes", what.minutes, "n", who)
      : what.name !== undefined ? { ...base, kind: "item-renamed", itemId: "dishes", name: what.name }
      : what.cadence !== undefined ? { ...base, kind: "cadence-changed", itemId: "dishes", cadence: what.cadence }
      : what.text !== undefined ? { ...base, kind: "item-howto", itemId: "dishes", text: what.text }
      : target !== undefined ? undo(n, target, who)
      : undefined;
    if (e === undefined) return;
    logs[who]?.push(e);
    if (e.kind !== "event-retracted") own.push(e.id);
  });
  return [logs["r"] ?? [], logs["s"] ?? []];
}

describe("two people sharing, whatever they do", () => {
  it("agree on the item once each has heard the other, in any order and however many syncs it took", async () => {
    await fc.assert(
      fc.property(fc.array(step, { maxLength: 14 }), fc.nat(14), fc.array(fc.nat(), { minLength: 40, maxLength: 40 }), (steps, cut, order) => {
        // An early sync part way, then a last one.
        const [r0, s0] = play(steps.slice(0, cut));
        const [r1, s1] = play(steps);
        const early = exchange(r0, s0);
        const heard = (log: CycleEvent[]): CycleEvent[] => log.filter((e) => e.kind === "shared-received");
        const [r, s] = exchange([...r1, ...heard(early[0])], [...s1, ...heard(early[1])]);
        const shuffled = r.map((e, i) => ({ e, k: order[i] ?? 0 })).sort((a, b) => a.k - b.k).map((x) => x.e);
        const [mine, theirs] = [reduce(shuffled).items["dishes"], reduce(s).items["dishes"]];
        expect(reduce(shuffled).items).toEqual(reduce(r).items);
        expect([mine?.name, mine?.cadence, mine?.lastDoneDay, mine?.howto]).toEqual([theirs?.name, theirs?.cadence, theirs?.lastDoneDay, theirs?.howto]);
        expect([mine?.category, theirs?.category]).toEqual(["House", "Chores"]);
      }),
      { numRuns: 500 }
    );
  });

  it("your own time is the same with or without the other person's check-ins", async () => {
    await fc.assert(
      fc.property(fc.array(step, { maxLength: 14 }), (steps) => {
        const [r, s] = play(steps);
        expect(reduce(exchange(r, s)[0]).logEntries).toEqual(reduce(r).logEntries);
      })
    );
  });

  it("nothing about an item that isn't shared, nor any category, tag or link, is ever sent", async () => {
    await fc.assert(
      fc.property(fc.array(step, { maxLength: 14 }), (steps) => {
        const secret = [added(0, "SECRET-ITEM", "SECRET-NAME", "SECRET-CATEGORY"), done(200, "SECRET-ITEM", DAYS[1]), log(201, "SECRET-ITEM", 9, "SECRET-NOTE"), { id: "r-how", at: at(203), v: 1 as const, kind: "item-howto" as const, itemId: "SECRET-ITEM", text: "SECRET-HOWTO" }, undo(202, "r-200")];
        const sent = outgoing([...play(steps)[0], ...secret], ryan);
        expect(JSON.stringify(sent)).not.toContain("SECRET");
        expect(JSON.stringify(sent)).not.toContain("House");
        // What's sent reads back as it was.
        expect(sent.map(parseShared)).toEqual(sent);
      })
    );
  });

  it("anything that isn't a shared fact is refused, and a bad one in a backup changes nothing", async () => {
    await fc.assert(
      fc.property(fc.anything(), (v) => {
        expect(receive(ryans, [v])).toEqual([]);
      })
    );
    const ok = outgoing(sams, sam)[0];
    for (const bad of [{ ...ok, at: "yesterday" }, { ...ok, by: {} }, { ...ok, fact: { kind: "done", day: "2026-02-31" } }, { ...ok, fact: { kind: "cadence", cadence: { kind: "hourly" } } }])
      expect(parseShared(bad)).toBeUndefined();
  });
});

/** The log once everything that should follow has, as the app does after each change. */
function settle(log: CycleEvent[], n: number, who: string): CycleEvent[] {
  return [...log, ...shareFollowUps(reduce(log)).map((x, i): CycleEvent => ({ ...x, id: `${who}-f${String(n)}-${String(i)}`, at: at(n), v: 1 }))];
}
const setUp = (who: string, person: Person): CycleEvent => ({ id: `${who}-set`, at: at(0), v: 1, kind: "sharing-set", repo: "https://github.com/our-farm/shared", person: person.id, name: person.name });
const house: CycleEvent = { id: "r-house", at: at(1), v: 1, kind: "category-shared", category: "House", groupId: "g1" };
const names = (log: CycleEvent[]): string[] => Object.values(reduce(log).items).filter((i) => i.shared === true).map((i) => i.name).sort();

describe("sharing a whole category (ADR-0060)", () => {
  it("shares what's in it, what's added, moved or renamed into it, and nothing else", () => {
    let log = settle([setUp("r", ryan), added(0, "a", "Dishes", "House"), added(0, "b", "Cello", "Music"), added(0, "c", "Bins", "Yard"), house], 2, "r");
    expect(names(log)).toEqual(["Dishes"]);
    log = settle([...log, added(3, "d", "Sweep", "House"), { id: "r-mv", at: at(3), v: 1, kind: "item-recategorized", itemId: "c", category: "House" }], 4, "r");
    expect(names(log)).toEqual(["Bins", "Dishes", "Sweep"]);
    log = settle([...log, { id: "r-rn", at: at(5), v: 1, kind: "category-renamed", from: "House", to: "Home" }, added(5, "e", "Mop", "Home")], 6, "r");
    expect(names(log)).toEqual(["Bins", "Dishes", "Mop", "Sweep"]);
    expect(JSON.stringify(outgoing(log, ryan))).not.toMatch(/Cello|Music|Yard/);
    expect(shareFollowUps(reduce(log))).toEqual([]);
  });

  it("an item you stop stays stopped, and once the category is stopped nothing new is shared", () => {
    let log = settle([setUp("r", ryan), added(0, "a", "Dishes", "House"), house], 2, "r");
    log = settle([...log, { id: "r-st", at: at(3), v: 1, kind: "item-unshared", itemId: "a" }], 4, "r");
    expect(names(log)).toEqual([]);
    log = settle([...log, { id: "r-un", at: at(5), v: 1, kind: "category-unshared", groupId: "g1" }, added(6, "d", "Sweep", "House")], 7, "r");
    expect(names(log)).toEqual([]);
  });

  it("one yes takes all of it and what comes later, but an item they already have still asks", () => {
    const r1 = settle([setUp("r", ryan), added(0, "a", "Dishes", "House"), added(0, "h", "Hens", "House"), house], 2, "r");
    let s = [setUp("s", sam), added(0, "h", "My hens", "Birds", "s")];
    s = [...s, ...receive(s, outgoing(r1, ryan))];
    expect(reduce(s).sharedOffers.map((o) => [o.name, o.group?.name, o.have])).toEqual([["Dishes", "House", undefined], ["Hens", "House", true]]);
    expect(shareFollowUps(reduce(s))).toEqual([]);
    s = settle([...s, { id: "s-join", at: at(3), v: 1, kind: "group-joined", groupId: "g1", category: "Chores" }], 4, "s");
    expect(reduce(s).items["a"]).toMatchObject({ category: "Chores", shared: true });
    expect(reduce(s).items["h"]).toMatchObject({ name: "My hens", category: "Birds" });
    const r2 = settle([...r1, added(5, "d", "Sweep", "House")], 6, "r");
    s = settle([...s, ...receive(s, outgoing(r2, ryan)), added(7, "p", "Private", "Chores", "s")], 8, "s");
    expect(names(s)).toEqual(["Dishes", "Sweep"]);
    // One way: what they put in their category isn't sent back.
    expect(JSON.stringify(outgoing(s, sam))).not.toMatch(/Private|Chores/);
  });

  it("whatever is put where, only items in a shared category are ever shared, and it always settles at once", async () => {
    const cats = ["House", "Music", "Yard"] as const;
    const move = fc.record({ item: fc.constantFrom("a", "b", "c", "d"), to: fc.constantFrom(...cats), stop: fc.boolean() });
    await fc.assert(
      fc.property(fc.array(move, { maxLength: 12 }), (moves) => {
        let log: CycleEvent[] = [setUp("r", ryan), house];
        const been = new Set<string>();
        moves.forEach(({ item, to, stop }, i) => {
          const n = 10 + i * 2;
          const base = { id: `r-m${String(n)}`, at: at(n), v: 1 as const };
          log.push(reduce(log).items[item] === undefined ? { ...added(n, item, item, to) } : stop ? { ...base, kind: "item-unshared", itemId: item } : { ...base, kind: "item-recategorized", itemId: item, category: to });
          if (reduce(log).items[item]?.category === "House") been.add(item);
          log = settle(log, n + 1, "r");
          expect(shareFollowUps(reduce(log))).toEqual([]);
        });
        for (const e of outgoing(log, ryan)) expect(been.has(e.itemId)).toBe(true);
        expect(JSON.stringify(outgoing(log, ryan))).not.toMatch(/Music|Yard/);
      })
    );
  });

  it("the same item added by two devices of yours is one item, and keeps what was done on it", () => {
    const log = [added(1, "a", "Dishes", "House"), done(2, "a", DAYS[1]), { ...added(3, "a", "Dishes", "Chores"), id: "other-device" }];
    expect(reduce(log).items["a"]).toMatchObject({ category: "House", lastDoneDay: DAYS[1] });
  });
});

describe("an item's how-to (ADR-0063)", () => {
  const how = (n: number, text: string, who = "r"): CycleEvent => ({ id: `${who}-h${String(n)}`, at: at(n), v: 1, kind: "item-howto", itemId: "dishes", text });
  it("written before sharing, it goes with the offer; changed by either, both have the latest; taken away, neither has it", () => {
    const r = [added(0, "dishes", "Dishes", "House"), how(1, "Hot water"), { ...share(2, "dishes", "Dishes"), howto: "Hot water" }];
    const offer = reduce(receive([], outgoing(r, ryan))).sharedOffers[0];
    expect(offer?.howto).toBe("Hot water");
    const s = [added(3, "dishes", "Dishes", "Chores", "s"), how(3, "Hot water", "s"), share(3, "dishes", "Dishes", "s"), how(6, "Rinse first", "s")];
    const [r1, s1] = exchange(r, s);
    expect([reduce(r1).items["dishes"]?.howto, reduce(s1).items["dishes"]?.howto]).toEqual(["Rinse first", "Rinse first"]);
    const [r2, s2] = exchange([...r, how(8, "")], s);
    expect([reduce(r2).items["dishes"]?.howto, reduce(s2).items["dishes"]?.howto]).toEqual([undefined, undefined]);
  });
  it("one only the other person had fills yours in, and too long a one is refused", () => {
    const r = [added(0, "dishes", "Dishes", "House"), share(2, "dishes", "Dishes")];
    const s = [added(1, "dishes", "Dishes", "Chores", "s"), how(1, "Rinse first", "s"), { ...share(3, "dishes", "Dishes", "s"), howto: "Rinse first" }];
    expect(reduce(exchange(r, s)[0]).items["dishes"]?.howto).toBe("Rinse first");
    expect(parseShared({ ...outgoing(r, ryan)[0], fact: { kind: "howto", text: "x".repeat(301) } })).toBeUndefined();
    expect(reduce([...r, how(4, "x".repeat(301))]).items["dishes"]?.howto).toBeUndefined();
  });
});
