// The QuickStart walkthrough's reducer and what it writes (Epic O; ADR-0024, ADR-0064).
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import type { CycleEvent } from "./events";
import { startLink } from "./loop";
import type { Planned, Walk, WalkAction } from "./quickstart";
import { beginWalk, finished, parseTime, startEffort, startWalk, walk, written, youtubeId } from "./quickstart";
import { reduce } from "./reduce";
import type { Cadence, State } from "./types";

const PLAYER = "https://randallard.github.io/branching-video/player.html";
const ID = "aqz-KE-bpKQ";
const daily: Cadence = { kind: "daily" };

const cadence = fc.constantFrom<Cadence>(daily, { kind: "daily", atTime: { hour: 21, minute: 0 } }, { kind: "weekly", days: [6, 0] }, { kind: "one-off" });
const text = fc.oneof(fc.constantFrom("", "  ", "Practice cello", "Feed the dog", "x".repeat(200)), fc.string({ maxLength: 30 }));
const seconds = fc.option(fc.oneof(fc.integer({ min: -5, max: 400 }), fc.constant(Number.NaN)), { nil: undefined });

const action: fc.Arbitrary<WalkAction> = fc.oneof(
  fc.constantFrom<WalkAction>(
    { type: "walk" },
    { type: "skip" },
    { type: "is-video" },
    { type: "another" },
    { type: "enough" },
    { type: "enough", askBackup: true },
    { type: "backed-up" },
    { type: "back" },
    { type: "close" },
    { type: "background", how: "example" },
    { type: "background", how: "search" },
    { type: "bg-chosen", how: "upload" },
    { type: "bg-chosen", how: "example" }
  ),
  text.map((name): WalkAction => ({ type: "thing", name })),
  text.map((category): WalkAction => ({ type: "part-of", category })),
  text.map((name): WalkAction => ({ type: "effort", name })),
  fc.array(fc.oneof(text, fc.constantFrom("Yoga", "Limber")), { maxLength: 3 }).map((categories): WalkAction => ({ type: "under", categories })),
  cadence.map((c): WalkAction => ({ type: "often", cadence: c })),
  fc.tuple(fc.oneof(fc.constant(ID), text), text).map(([id, name]): WalkAction => ({ type: "video", id, name })),
  fc.record({ start: seconds, end: seconds }).map((r): WalkAction => ({ type: "range", ...r }))
);

const run = (actions: readonly WalkAction[], from: Walk = startWalk): Walk => actions.reduce(walk, from);
const starts = fc.constantFrom(beginWalk(true), beginWalk(false), startEffort);
const reachable = fc.tuple(starts, fc.array(action, { maxLength: 25 })).map(([from, as]) => run(as, from));

/** Walk it as the app does, writing what each step says to. */
function play(actions: readonly WalkAction[], from: Walk = startWalk): { w: Walk; wrote: Planned[]; state: State } {
  let w = from;
  let n = 0;
  const wrote: Planned[] = [];
  for (const a of actions) {
    const next = walk(w, a);
    const p = written(w, next, PLAYER, () => `item-${String(++n)}`);
    if (p !== undefined) wrote.push(p);
    w = next;
  }
  let k = 0;
  const base = () => ({ id: `e${String(k)}`, at: new Date(Date.UTC(2026, 11, 13, 0, 0, k++)).toISOString(), v: 1 as const });
  const events = wrote.flatMap((p): CycleEvent[] => [
    ...p.arrange.map((x): CycleEvent => ({ ...base(), ...x })),
    ...p.items.map((item): CycleEvent => ({ ...base(), kind: "item-added", item })),
    ...p.loops.map((l): CycleEvent => ({ ...base(), kind: "loop-step-set", ...l })),
  ]);
  return { w, wrote, state: reduce(events) };
}

describe("the walkthrough", () => {
  it("can always be put away, and once done or put away, nothing moves it", async () => {
    await fc.assert(
      fc.property(reachable, action, (w, a) => {
        expect(finished(walk(w, { type: "close" }))).toBe(true);
        if (finished(w)) expect(walk(w, a)).toBe(w);
      })
    );
  });

  it("going back never changes an answer, and lands on the step before", async () => {
    await fc.assert(
      fc.property(reachable, (w) => {
        fc.pre(!finished(w) && w.step !== "backup" && w.back.length > 0);
        const b = walk(w, { type: "back" });
        expect(b.answers).toEqual(w.answers);
        expect(b.step).toBe(w.back[w.back.length - 1]);
      })
    );
  });

  it("every step it reaches has a way on: answering it with something valid moves it", async () => {
    const answer: Record<string, WalkAction> = {
      background: { type: "skip" },
      "bg-examples": { type: "bg-chosen", how: "example" },
      "bg-search": { type: "bg-chosen", how: "search" },
      "bg-subject": { type: "bg-subject-done" },
      welcome: { type: "walk" },
      effort: { type: "effort", name: "Staying limber" },
      "effort-under": { type: "under", categories: [] },
      thing: { type: "thing", name: "Practice cello" },
      video: { type: "video", id: ID, name: "Bach" },
      "video-part": { type: "range" },
      often: { type: "often", cadence: daily },
      "part-of": { type: "part-of", category: "" },
      added: { type: "enough" },
      backup: { type: "backed-up" },
    };
    await fc.assert(
      fc.property(reachable, (w) => {
        fc.pre(!finished(w));
        const a = answer[w.step];
        expect(a).toBeDefined();
        if (a !== undefined) expect(walk(w, a).step).not.toBe(w.step);
      })
    );
  });

  it("an answer that isn't valid changes nothing", () => {
    const thing = run([{ type: "walk" }]);
    for (const bad of ["", "   ", "x".repeat(121)]) expect(walk(thing, { type: "thing", name: bad })).toBe(thing);
    const video = walk(thing, { type: "is-video" });
    expect(walk(video, { type: "video", id: "https://youtu.be/aqz-KE-bpKQ", name: "Bach" })).toBe(video);
    expect(walk(video, { type: "video", id: ID, name: " " })).toBe(video);
    const part = walk(video, { type: "video", id: ID, name: "Bach" });
    expect(walk(part, { type: "range", start: 30, end: 30 })).toBe(part);
    expect(walk(part, { type: "range", start: -1 })).toBe(part);
    const partOf = run([{ type: "walk" }, { type: "thing", name: "Hens" }, { type: "often", cadence: daily }]);
    expect(walk(partOf, { type: "part-of", category: "x".repeat(61) })).toBe(partOf);
  });

  it("O7: the backup step comes only when asked for, can't be gone back from, and either answer finishes", () => {
    const at = run([{ type: "walk" }, { type: "thing", name: "Hens" }, { type: "often", cadence: daily }, { type: "part-of", category: "Farm" }]);
    expect(at.step).toBe("added");
    expect(walk(at, { type: "enough" }).step).toBe("done");
    const backup = walk(at, { type: "enough", askBackup: true });
    expect(backup.step).toBe("backup");
    expect(walk(backup, { type: "back" })).toBe(backup);
    expect(walk(backup, { type: "backed-up" }).step).toBe("done");
    expect(walk(backup, { type: "skip" }).step).toBe("done");
  });
});

describe("what it adds (ADR-0064)", () => {
  it("Ryan's water habit: a thing, then another, each on the list as it's added", () => {
    const { w, state } = play([
      { type: "walk" },
      { type: "thing", name: " Set out a glass of water " },
      { type: "often", cadence: { kind: "daily", atTime: { hour: 21, minute: 0 } } },
      { type: "part-of", category: "Health" },
      { type: "another" },
      { type: "thing", name: "Drink the glass of water" },
      { type: "often", cadence: { kind: "daily", atTime: { hour: 7, minute: 0 } } },
    ]);
    // The first is in the log already, and the second starts in the same category.
    expect(Object.values(state.items).map((i) => [i.name, i.category, i.cadence.atTime?.hour])).toEqual([["Set out a glass of water", "Health", 21]]);
    expect(w.answers.partOf).toBe("Health");
  });

  it("no category is General, and a category is never named after the thing", () => {
    const { state } = play([{ type: "walk" }, { type: "thing", name: "Walk the puppy" }, { type: "often", cadence: daily }, { type: "part-of", category: " " }]);
    expect(Object.values(state.items).map((i) => i.category)).toEqual(["General"]);
  });

  it("a video: Start opens branching-video looping that part (O3b)", () => {
    const { state } = play([{ type: "walk" }, { type: "is-video" }, { type: "video", id: ID, name: "Bach" }, { type: "range", start: 90, end: 105 }, { type: "often", cadence: daily }, { type: "part-of", category: "Music" }]);
    const it = Object.values(state.items)[0];
    expect(it && startLink(it)).toBe(`${PLAYER}?v=${ID}&start=90&end=105&title=Bach&loop=1#part`);
  });

  it("gone back from a video to something typed, it carries no video", () => {
    const { state } = play([{ type: "walk" }, { type: "is-video" }, { type: "video", id: ID, name: "Bach" }, { type: "back" }, { type: "back" }, { type: "thing", name: "Hens" }, { type: "often", cadence: daily }, { type: "part-of", category: "Farm" }]);
    const it = Object.values(state.items)[0];
    expect([it?.name, it?.bvSource, it?.loop]).toEqual(["Hens", undefined, undefined]);
  });

  it("whatever is answered, what's in the log is exactly what it says it added, once each", async () => {
    await fc.assert(
      fc.property(starts, fc.array(action, { maxLength: 40 }), (from, as) => {
        const { w, wrote, state } = play(as, from);
        expect(Object.values(state.items).map((i) => [i.name, i.category, i.cadence])).toEqual(w.answers.added.map((t) => [t.name, t.category, t.cadence]));
        expect(wrote.flatMap((p) => p.loops)).toHaveLength(w.answers.added.filter((t) => t.video !== undefined).length);
        expect(wrote.filter((p) => p.arrange.length > 0)).toHaveLength(w.answers.effortAdded ? 1 : 0);
      }),
      { numRuns: 500 }
    );
  });
});

describe("choosing a background first (M3)", () => {
  it("starts on the background only on a device with no photo yet", () => {
    expect(beginWalk(false).step).toBe("background");
    expect(beginWalk(true)).toBe(startWalk);
  });

  it("every way through the background step reaches the welcome, keeping how it was chosen", () => {
    const bg = beginWalk(false);
    expect(walk(bg, { type: "skip" }).step).toBe("welcome");
    expect(walk(bg, { type: "skip" }).answers.background).toBeUndefined();
    expect(walk(bg, { type: "bg-chosen", how: "upload" }).answers.background).toBe("upload");
    for (const how of ["example", "search"] as const) {
      const sub = walk(bg, { type: "background", how });
      expect(sub.step).toBe(how === "example" ? "bg-examples" : "bg-search");
      expect(walk(sub, { type: "skip" })).toBe(sub);
      const chosen = walk(sub, { type: "bg-chosen", how });
      expect(chosen.answers.background).toBe(how);
      // UAT #17: a found photo asks where its subject is; an example already knows.
      expect(chosen.step).toBe(how === "example" ? "welcome" : "bg-subject");
      const on = how === "example" ? chosen : walk(chosen, { type: "bg-subject-done" });
      expect(on.step).toBe("welcome");
      if (how !== "example") expect(walk(chosen, { type: "skip" }).step).toBe("welcome"); // Skip: the centre
      // Back from the welcome returns through each step to the first.
      let w = on;
      while (w.back.length > 0) w = walk(w, { type: "back" });
      expect(w.step).toBe("background");
    }
    const up = walk(bg, { type: "bg-chosen", how: "upload" });
    expect(up.step).toBe("bg-subject");
    expect(walk(up, { type: "back" }).step).toBe("background");
  });

  it("skipping at the welcome after the background still closes the walkthrough", () => {
    const w = walk(walk(beginWalk(false), { type: "skip" }), { type: "skip" });
    expect(w.step).toBe("closed");
  });

});

describe("reading what was typed", () => {
  it("finds the id in every kind of YouTube link, and nowhere else", () => {
    for (const link of [
      ID,
      `https://www.youtube.com/watch?v=${ID}&t=30`,
      `https://m.youtube.com/watch?v=${ID}`,
      `https://youtu.be/${ID}?si=abc`,
      `https://youtube.com/shorts/${ID}`,
      `https://www.youtube.com/embed/${ID}`,
      `https://www.youtube.com/live/${ID}`,
    ]) {
      expect(youtubeId(link)).toBe(ID);
    }
    for (const bad of ["", "cello", `https://example.com/watch?v=${ID}`, "https://youtu.be/short", `javascript:${ID}`]) {
      expect(youtubeId(bad)).toBeUndefined();
    }
  });

  it("reads seconds and m:ss alike", async () => {
    expect(parseTime("90")).toBe(90);
    expect(parseTime("1:30")).toBe(90);
    expect(parseTime("1:30.5")).toBe(90.5);
    for (const bad of ["", "-1", "1:75", "soon"]) expect(parseTime(bad)).toBeUndefined();
    await fc.assert(
      fc.property(fc.integer({ min: 0, max: 600 }), fc.integer({ min: 0, max: 59 }), (m, s) => {
        expect(parseTime(`${String(m)}:${String(s).padStart(2, "0")}`)).toBe(m * 60 + s);
      })
    );
  });
});

describe("starting an effort (O9)", () => {
  it("labels the effort, puts what was chosen under it, and what's done for it in it, without asking", () => {
    const { w, state } = play([{ type: "effort", name: " Staying limber " }, { type: "under", categories: ["Yoga", "Yoga", "Staying limber"] }, { type: "thing", name: "Morning stretch" }, { type: "often", cadence: { kind: "weekly" } }], startEffort);
    expect(w.step).toBe("added");
    expect(state.categories.byName["Staying limber"]?.label).toBe("effort");
    expect(state.categories.byName["Yoga"]?.parent).toBe("Staying limber");
    expect(Object.values(state.items).map((i) => [i.name, i.category])).toEqual([["Morning stretch", "Staying limber"]]);
  });
  it("can start with nothing to do for it yet, and the next thing doesn't start it twice", () => {
    const from: WalkAction[] = [{ type: "effort", name: "Garden" }, { type: "under", categories: [] }, { type: "skip" }];
    const { w, state, wrote } = play([...from, { type: "another" }, { type: "thing", name: "Weed" }, { type: "often", cadence: daily }], startEffort);
    expect(wrote[0]?.items).toEqual([]);
    expect(wrote.flatMap((p) => p.arrange)).toHaveLength(1);
    expect(Object.values(state.items).map((i) => i.category)).toEqual(["Garden"]);
    expect(w.step).toBe("added");
  });
});
