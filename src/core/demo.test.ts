// Story J2 (ADR-0080): nothing private is left in what demo mode reads, whatever order it was logged in.
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { parseBundle } from "./bundle";
import { demoEvents, privacyOf } from "./demo";
import type { CycleEvent } from "./events";
import { itemHistory } from "./itemlog";
import { reduce } from "./reduce";

type Input = CycleEvent extends infer E ? (E extends CycleEvent ? Omit<E, "id" | "at" | "v"> : never) : never;
const log = (...inputs: Input[]): CycleEvent[] =>
  inputs.map((e, i): CycleEvent => ({ ...e, id: `e${String(i).padStart(4, "0")}`, at: new Date(Date.UTC(2026, 5, 1) + i * 1000).toISOString(), v: 1 }));
const shown = (events: CycleEvent[]) => reduce(demoEvents(events, reduce(events)));
const add = (id: string, category: string): Input => ({ kind: "item-added", item: { id, name: id, category, cadence: { kind: "daily" } } });
const time = (entryId: string, category: string, itemId?: string, tags: string[] = []): Input => ({ kind: "time-logged", entryId, category, minutes: 10, tags, ...(itemId !== undefined ? { itemId } : {}) });
const hide = (category: string, on = true): Input => ({ kind: "category-private", category, private: on });

describe("demo mode's view of the log (J2)", () => {
  it("changes nothing when nothing is private or shared", () => {
    const events = log(add("scales", "music"), time("t1", "music", "scales"), { kind: "item-done", itemId: "scales" });
    expect(shown(events)).toEqual(reduce(events));
  });

  it("leaves out a private item, its time and its history, and keeps the rest", () => {
    const events = log(add("scales", "music"), add("secret", "music"), time("t1", "music", "scales"), time("t2", "music", "secret"), { kind: "item-private", itemId: "secret", private: true });
    const s = shown(events);
    expect(Object.keys(s.items)).toEqual(["scales"]);
    expect(s.logEntries.map((l) => l.id)).toEqual(["t1"]);
    expect(itemHistory(demoEvents(events, reduce(events)), s).map((r) => r.itemId)).toEqual(["scales"]);
  });

  it("covers what's under a private category, follows its rename, and the last mark wins", () => {
    const base: Input[] = [add("a", "Health"), add("b", "Therapy"), add("c", "music"), { kind: "category-placed", category: "Therapy", parent: "Health" }, hide("Health"), { kind: "category-renamed", from: "Health", to: "Wellbeing" }];
    expect(Object.keys(shown(log(...base)).items)).toEqual(["c"]);
    expect(Object.keys(shown(log(...base, hide("Wellbeing", false))).items)).toEqual(["a", "b", "c"]);
  });

  it("shows an item moved out of a private category without saying where it was", () => {
    const events = log(add("a", "Therapy"), { kind: "item-recategorized", itemId: "a", category: "music" }, hide("Therapy"));
    const seen = demoEvents(events, reduce(events));
    expect(reduce(seen).items["a"]?.category).toBe("music");
    expect(JSON.stringify(seen)).not.toContain("Therapy");
    expect(itemHistory(seen, reduce(seen)).map((r) => r.change.kind)).toEqual(["added"]);
  });

  it("leaves out time corrected out of a private category, and private names used as tags", () => {
    const events = log(
      time("t1", "Therapy"),
      { kind: "log-corrected", targetEntryId: "t1", patch: { category: "music" } },
      time("t2", "music", undefined, ["therapy", "slow"]),
      hide("Therapy")
    );
    const s = shown(events);
    expect(s.logEntries.map((l) => [l.id, l.tags])).toEqual([["t2", ["slow"]]]);
  });

  it("hides what's shared, and with whom, without a mark", () => {
    const events = log(
      add("dishes", "home"), add("scales", "music"), add("bins", "chores"),
      { kind: "sharing-set", repo: "https://github.com/a/b", person: "me", name: "Robin" },
      { kind: "item-shared", itemId: "dishes", name: "dishes", cadence: { kind: "daily" } },
      { kind: "category-shared", category: "chores", groupId: "g" }
    );
    const s = shown(events);
    expect(Object.keys(s.items)).toEqual(["scales"]);
    expect(s.sharing).toBeUndefined();
    expect(JSON.stringify(demoEvents(events, reduce(events)))).not.toContain("Robin");
  });

  it("hides every save of a post once about something private", () => {
    const post = (title: string, category: string): Input => ({ kind: "post-saved", postId: "p", category, title, tags: [], notes: "", photos: [{ id: "ph", alt: "" }] });
    const s = shown(log(post("one", "Therapy"), post("two", "music"), hide("Therapy")));
    expect(s.savedPosts).toEqual([]);
    expect(s.droppedPostPhotos).toEqual([]);
  });

  it("leaves out a kind it doesn't know", () => {
    const newer = { id: "z", at: "2026-06-02T00:00:00.000Z", v: 1, kind: "from-the-future", text: "hush" };
    const events = parseBundle(JSON.stringify({ format: "cycle-in-events", bundleVersion: 1, exportedAt: newer.at, events: [newer] }));
    expect(events).toHaveLength(1);
    expect(demoEvents(events, reduce(events))).toEqual([]);
  });

  // Names no generated note or id could contain by accident.
  const cats = ["Q-alpha", "Q-beta", "Q-gamma", "Q-delta"];
  const cat = fc.constantFrom(...cats);
  const item = fc.constantFrom("i1", "i2", "i3");
  const entry = fc.constantFrom("t1", "t2", "t3");
  const input: fc.Arbitrary<Input> = fc.oneof(
    fc.tuple(item, cat).map(([i, c]) => add(i, c)),
    fc.tuple(item, cat, fc.option(cat, { nil: undefined })).map(([itemId, category, sub]): Input => ({ kind: "item-recategorized", itemId, category, ...(sub !== undefined ? { subCategory: sub } : {}) })),
    fc.tuple(entry, cat, fc.option(item, { nil: undefined }), fc.array(cat, { maxLength: 2 })).map(([t, c, i, tags]) => time(t, c, i, tags)),
    fc.tuple(entry, cat, fc.array(cat, { maxLength: 2 })).map(([targetEntryId, category, tags]): Input => ({ kind: "log-corrected", targetEntryId, patch: { category, tags } })),
    fc.tuple(cat, fc.option(cat, { nil: undefined })).map(([category, parent]): Input => ({ kind: "category-placed", category, ...(parent !== undefined ? { parent } : {}) })),
    fc.tuple(cat, cat).map(([from, to]): Input => ({ kind: "category-renamed", from, to })),
    fc.tuple(cat, fc.boolean()).map(([c, on]) => hide(c, on)),
    fc.tuple(item, fc.boolean()).map(([itemId, on]): Input => ({ kind: "item-private", itemId, private: on })),
    item.map((itemId): Input => ({ kind: "item-done", itemId })),
    fc.tuple(cat, fc.option(entry, { nil: undefined })).map(([category, entryId]): Input => ({ kind: "post-saved", postId: "p", category, title: "x", tags: [], notes: "", photos: [], ...(entryId !== undefined ? { entryId } : {}) })),
    fc.nat(20).map((n): Input => ({ kind: "event-retracted", targetEventId: `e${String(n).padStart(4, "0")}` }))
  );

  it("never names a hidden category or item, for any log", async () => {
    await fc.assert(
      fc.property(fc.array(input, { maxLength: 25 }), (inputs) => {
        const events = log(...inputs);
        const full = reduce(events);
        const p = privacyOf(events, full);
        const text = JSON.stringify(demoEvents(events, full));
        for (const c of cats) if (p.hidesCategory(c)) expect(text).not.toContain(c);
        for (const i of Object.keys(full.items)) if (p.hidesItem(i)) expect(text).not.toContain(`"${i}"`);
      }),
      { numRuns: 5000 }
    );
  });

  it("keeps every item that isn't hidden, in its own category, for any log", async () => {
    await fc.assert(
      fc.property(fc.array(input, { maxLength: 25 }), (inputs) => {
        const events = log(...inputs);
        const full = reduce(events);
        const p = privacyOf(events, full);
        const s = reduce(demoEvents(events, full));
        const kept = Object.values(full.items).filter((i) => !p.hidesItem(i.id));
        expect(Object.keys(s.items).sort()).toEqual(kept.map((i) => i.id).sort());
        for (const i of kept) expect(s.items[i.id]?.category).toBe(i.category);
      }),
      { numRuns: 5000 }
    );
  });
});
