// Stories O1–O3 (ADR-0024): the QuickStart walkthrough's reducer and what its answers add.
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import type { CycleEvent } from "./events";
import { startLink } from "./loop";
import type { Walk, WalkAction } from "./quickstart";
import { beginWalk, finished, parseTime, plan, startEffort, startWalk, walk, youtubeId } from "./quickstart";
import { reduce } from "./reduce";

const PLAYER = "https://randallard.github.io/branching-video/player.html";
const ID = "aqz-KE-bpKQ";

const often = fc.constantFrom("daily" as const, "weekly" as const, "monthly" as const, "one-off" as const);
const text = fc.oneof(fc.constantFrom("", "  ", "Cello", "Water", "x".repeat(200)), fc.string({ maxLength: 30 }));
const time = fc.option(fc.record({ hour: fc.integer({ min: -1, max: 24 }), minute: fc.integer({ min: -1, max: 60 }) }), {
  nil: undefined,
});
const seconds = fc.option(fc.oneof(fc.integer({ min: -5, max: 400 }), fc.constant(Number.NaN)), { nil: undefined });

const action: fc.Arbitrary<WalkAction> = fc.oneof(
  fc.constantFrom<WalkAction>(
    { type: "walk" },
    { type: "skip" },
    { type: "no-skill" },
    { type: "confirm" },
    { type: "confirm", askBackup: true },
    { type: "backed-up" },
    { type: "back" },
    { type: "close" },
    { type: "shape", inParts: true },
    { type: "shape", inParts: false },
    { type: "what", kind: "task" },
    { type: "what", kind: "video" },
    { type: "what", kind: "none" },
    { type: "background", how: "example" },
    { type: "background", how: "search" },
    { type: "bg-chosen", how: "upload" },
    { type: "bg-chosen", how: "example" },
    { type: "bg-chosen", how: "search" }
  ),
  fc.tuple(text, fc.boolean()).map(([name, inUse]): WalkAction => ({ type: "skill", name, inUse })),
  text.map((name): WalkAction => ({ type: "practice", name })),
  text.map((category): WalkAction => ({ type: "part-of", category })),
  text.map((name): WalkAction => ({ type: "effort", name })),
  fc.array(fc.oneof(text, fc.constantFrom("Yoga", "Limber")), { maxLength: 3 }).map((categories): WalkAction => ({ type: "under", categories })),
  text.map((name): WalkAction => ({ type: "task", name })),
  often.map((o): WalkAction => ({ type: "often", often: o })),
  fc.oneof(fc.constant(ID), text).map((id): WalkAction => ({ type: "video", id })),
  fc.record({ start: seconds, end: seconds }).map((r): WalkAction => ({ type: "range", ...r })),
  fc
    .array(fc.record({ name: text, time }), { maxLength: 3 })
    .map((parts): WalkAction => ({ type: "parts", parts: parts.map((p) => (p.time ? p : { name: p.name })) }))
);

const run = (actions: readonly WalkAction[], from: Walk = startWalk): Walk => actions.reduce(walk, from);
/** From either start: the welcome (a device with a photo) or story M3's background step. */
const reachable = fc
  .tuple(fc.constantFrom("photo", "no-photo", "effort"), fc.array(action, { maxLength: 25 }))
  .map(([from, as]) => run(as, from === "effort" ? startEffort : beginWalk(from === "photo")));

/** A walkthrough answered all the way through with valid answers, any branch, possibly with some
 * going back on the way (which keeps answers, so the finish is the same). */
const completed: fc.Arbitrary<Walk> = fc
  .record({
    skill: fc.option(fc.constantFrom("Cello", "Piano", "Spanish"), { nil: undefined }),
    practice: fc.option(fc.constantFrom("Practice", "Scales"), { nil: undefined }),
    skillOf: fc.option(fc.constantFrom("Music", "Learning"), { nil: undefined }),
    partOf: fc.option(fc.constantFrom("Health", "Cello"), { nil: undefined }),
    skillOften: often,
    kind: fc.constantFrom("task" as const, "video" as const, "none" as const),
    task: fc.constantFrom("Water glass", "Stretch"),
    taskOften: often,
    inParts: fc.boolean(),
    parts: fc.array(
      fc.record({
        name: fc.constantFrom("Set out a glass", "Drink it", "Stretch"),
        time: fc.option(fc.record({ hour: fc.integer({ min: 0, max: 23 }), minute: fc.integer({ min: 0, max: 59 }) }), {
          nil: undefined,
        }),
      }),
      { minLength: 1, maxLength: 3 }
    ),
    start: fc.option(fc.integer({ min: 0, max: 100 }), { nil: undefined }),
    length: fc.option(fc.integer({ min: 1, max: 100 }), { nil: undefined }),
  })
  .map((r) => {
    const as: WalkAction[] = [{ type: "walk" }];
    const parts = (r.inParts ? r.parts : r.parts.slice(0, 1)).map((p) => (p.time ? p : { name: p.name }));
    const partOf: WalkAction = r.partOf !== undefined ? { type: "part-of", category: r.partOf } : { type: "skip" };
    if (r.skill !== undefined) {
      as.push({ type: "skill", name: r.skill }, r.skillOf !== undefined ? { type: "part-of", category: r.skillOf } : { type: "skip" }, r.practice !== undefined ? { type: "practice", name: r.practice } : { type: "skip" }, { type: "often", often: r.skillOften });
      if (r.practice !== undefined && r.skillOften === "daily") as.push({ type: "shape", inParts: r.inParts }, { type: "parts", parts });
    } else as.push({ type: "no-skill" });
    as.push({ type: "what", kind: r.kind });
    if (r.kind === "task") {
      as.push({ type: "task", name: r.task }, partOf, { type: "often", often: r.taskOften });
      if (r.taskOften === "daily") {
        as.push({ type: "shape", inParts: r.inParts }, { type: "parts", parts });
      }
    } else if (r.kind === "video") {
      as.push(
        { type: "video", id: ID },
        { type: "range", start: r.start, end: r.length === undefined ? undefined : (r.start ?? 0) + r.length }
      );
      if (r.skill === undefined || r.practice !== undefined) as.push(partOf);
    }
    as.push({ type: "confirm" });
    return run(as);
  });

describe("the walkthrough reducer (O1–O3)", () => {
  it("can always be put away, from anywhere", async () => {
    await fc.assert(
      fc.property(reachable, (w) => {
        expect(finished(walk(w, { type: "close" }))).toBe(true);
      })
    );
  });

  it("once done or put away, nothing moves it", async () => {
    await fc.assert(
      fc.property(reachable, action, (w, a) => {
        fc.pre(finished(w));
        expect(walk(w, a)).toBe(w);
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
        expect(b.back).toEqual(w.back.slice(0, -1));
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
      skill: { type: "skill", name: "Cello" },
      "skill-of": { type: "part-of", category: "Music" },
      "skill-do": { type: "practice", name: "Practice" },
      "skill-often": { type: "often", often: "daily" },
      "skill-shape": { type: "shape", inParts: true },
      "skill-parts": { type: "parts", parts: [{ name: "Scales" }] },
      "part-of": { type: "part-of", category: "Health" },
      what: { type: "what", kind: "none" },
      task: { type: "task", name: "Water" },
      "task-often": { type: "often", often: "daily" },
      "task-shape": { type: "shape", inParts: false },
      "task-parts": { type: "parts", parts: [{ name: "Drink water" }] },
      video: { type: "video", id: ID },
      "video-part": { type: "range" },
      review: { type: "confirm" },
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

  it("O7: the backup step comes only when asked for, can't be gone back from, and either answer finishes", async () => {
    await fc.assert(
      fc.property(fc.constantFrom("Cello", "Spanish"), fc.constantFrom<WalkAction>({ type: "what", kind: "none" }, { type: "back" }), fc.boolean(), (skill, detour, ask) => {
        const w = run([{ type: "walk" }, { type: "skill", name: skill }, { type: "skip" }, { type: "skip" }, { type: "often", often: "daily" }, detour, ...(detour.type === "back" ? [{ type: "often", often: "daily" } as const, { type: "what", kind: "none" } as const] : [])]);
        expect(w.step).toBe("review");
        const next = walk(w, { type: "confirm", askBackup: ask });
        expect(next.step).toBe(ask ? "backup" : "done");
        if (!ask) return;
        expect(walk(next, { type: "back" })).toBe(next);
        expect(walk(next, { type: "backed-up" }).step).toBe("done");
        expect(walk(next, { type: "skip" }).step).toBe("done");
        expect(walk(next, { type: "confirm" })).toBe(next);
      })
    );
  });

  it("an answer that isn't valid changes nothing", () => {
    const at = (actions: WalkAction[]) => run(actions);
    const skill = at([{ type: "walk" }]);
    for (const bad of ["", "   ", "x".repeat(61)]) expect(walk(skill, { type: "skill", name: bad })).toBe(skill);
    const video = at([{ type: "walk" }, { type: "no-skill" }, { type: "what", kind: "video" }]);
    expect(walk(video, { type: "video", id: "https://youtu.be/aqz-KE-bpKQ" })).toBe(video);
    const part = walk(video, { type: "video", id: ID });
    expect(walk(part, { type: "range", start: 30, end: 30 })).toBe(part);
    expect(walk(part, { type: "range", start: -1 })).toBe(part);
    const parts = at([
      { type: "walk" },
      { type: "no-skill" },
      { type: "what", kind: "task" },
      { type: "task", name: "Water" },
      { type: "skip" },
      { type: "often", often: "daily" },
      { type: "shape", inParts: true },
    ]);
    expect(walk(parts, { type: "parts", parts: [] })).toBe(parts);
    expect(walk(parts, { type: "parts", parts: [{ name: "Drink", time: { hour: 24, minute: 0 } }] })).toBe(parts);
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

  it("the background adds nothing to the log: the plan is the same however it was chosen", async () => {
    await fc.assert(
      fc.property(completed, fc.constantFrom(undefined, "upload" as const, "example" as const, "search" as const), (w, how) => {
        const a = { ...w.answers };
        if (how === undefined) delete a.background;
        else a.background = how;
        let n = 0;
        let m = 0;
        expect(plan(a, PLAYER, () => `i-${String(++n)}`)).toEqual(plan(w.answers, PLAYER, () => `i-${String(++m)}`));
      })
    );
  });
});

/** The events the app writes for a plan: each item, then its loop. */
function eventsOf(w: Walk): CycleEvent[] {
  let n = 0;
  const p = plan(w.answers, PLAYER, () => `item-${String(++n)}`);
  const at = "2026-12-13T00:00:00.000Z";
  return [
    ...p.items.map((item, i): CycleEvent => ({ id: `add-${String(i)}`, at, v: 1, kind: "item-added", item })),
    ...p.loops.map((l, i): CycleEvent => ({ id: `loop-${String(i)}`, at, v: 1, kind: "loop-step-set", ...l })),
  ];
}

describe("what the answers add", () => {
  it("Ryan's water habit: two daily parts at their times, in the category he chose (his first real test)", () => {
    const w = run([
      { type: "walk" },
      { type: "no-skill" },
      { type: "what", kind: "task" },
      { type: "task", name: "Water glass" },
      { type: "part-of", category: "Health" },
      { type: "often", often: "daily" },
      { type: "shape", inParts: true },
      {
        type: "parts",
        parts: [
          { name: "Set out a glass of water", time: { hour: 21, minute: 0 } },
          { name: "Drink the glass of water", time: { hour: 7, minute: 0 } },
        ],
      },
      { type: "confirm" },
    ]);
    expect(w.step).toBe("done");
    const items = Object.values(reduce(eventsOf(w)).items);
    expect(items.map((i) => [i.name, i.category, i.subCategory, i.cadence])).toEqual([
      ["Set out a glass of water", "Health", "Water glass", { kind: "daily", atTime: { hour: 21, minute: 0 } }],
      ["Drink the glass of water", "Health", "Water glass", { kind: "daily", atTime: { hour: 7, minute: 0 } }],
    ]);
  });

  it("a skill with a video: Start opens branching-video looping that part (O3b)", () => {
    const w = run([
      { type: "walk" },
      { type: "skill", name: "Cello" },
      { type: "skip" },
      { type: "skip" },
      { type: "often", often: "daily" },
      { type: "what", kind: "video" },
      { type: "video", id: ID },
      { type: "range", start: 90, end: 105 },
      { type: "confirm" },
    ]);
    const items = Object.values(reduce(eventsOf(w)).items);
    expect(items).toHaveLength(1);
    const cello = items[0];
    expect(cello?.name).toBe("Cello");
    expect(cello && startLink(cello)).toBe(`${PLAYER}?v=${ID}&start=90&end=105&title=Cello&loop=1#part`);
  });

  it("any finished walkthrough's plan is accepted by the reducer whole: every item and every loop", async () => {
    await fc.assert(
      fc.property(completed, (w) => {
        expect(w.step).toBe("done");
        const events = eventsOf(w);
        const state = reduce(events);
        const added = events.filter((e) => e.kind === "item-added");
        expect(Object.keys(state.items)).toHaveLength(added.length);
        for (const e of events) if (e.kind === "loop-step-set") expect(state.items[e.itemId]?.loop).toBeDefined();
        expect(added.length).toBeGreaterThanOrEqual(w.answers.kind === "none" && w.answers.skill === undefined ? 0 : 1);
      })
    );
  });

  it("only the branch last chosen counts: a task never carries a video, and none adds no task", async () => {
    await fc.assert(
      fc.property(reachable, (w) => {
        const p = plan(w.answers, PLAYER, () => "x");
        if (w.answers.kind !== "video") expect(p.loops).toHaveLength(0);
        const ofSkill = plan({ ...w.answers, kind: "none" }, PLAYER, () => "x").items.length;
        if (w.answers.kind !== "task") expect(p.items.length).toBeLessThanOrEqual(ofSkill + 1);
      })
    );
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
  const effortRun = (as: WalkAction[]) => run(as, startEffort);
  it("labels the effort, and puts what was chosen and the new task under it, through B2's own events", () => {
    const w = effortRun([
      { type: "effort", name: " Staying limber " },
      { type: "under", categories: ["Yoga", "Yoga", "Staying limber"] },
      { type: "task", name: "Morning stretch" },
      { type: "often", often: "weekly" },
    ]);
    expect(w.step).toBe("review");
    let n = 0;
    const p = plan(w.answers, PLAYER, () => `id${String(n++)}`);
    expect(p.arrange).toEqual([
      { kind: "category-labeled", category: "Staying limber", label: "effort" },
      { kind: "category-placed", category: "Yoga", parent: "Staying limber" },
    ]);
    const events: CycleEvent[] = [...p.arrange, ...p.items.map((item) => ({ kind: "item-added" as const, item }))].map(
      (body, i) => ({ ...body, id: `e${String(i)}`, at: `2026-12-14T10:00:0${String(i)}Z`, v: 1 as const })
    );
    const state = reduce(events);
    expect(state.categories.byName["Staying limber"]?.label).toBe("effort");
    // Story O14: the first task is in the effort itself, not in a category of its own name.
    expect(Object.values(state.items).map((i) => [i.name, i.category])).toEqual([["Morning stretch", "Staying limber"]]);
    expect(state.categories.byName["Yoga"]?.parent).toBe("Staying limber");
  });
  it("can start with no task yet, and adds no items then", () => {
    const w = effortRun([{ type: "effort", name: "Staying limber" }, { type: "under", categories: [] }, { type: "skip" }]);
    expect(w.step).toBe("review");
    const p = plan(w.answers, PLAYER, () => "x");
    expect(p.items).toEqual([]);
    expect(p.arrange).toEqual([{ kind: "category-labeled", category: "Staying limber", label: "effort" }]);
  });
  it("refuses an empty or too-long name, and a name under it that's too long", () => {
    for (const bad of ["", "  ", "x".repeat(61)]) expect(walk(startEffort, { type: "effort", name: bad })).toBe(startEffort);
    const named = effortRun([{ type: "effort", name: "Limber" }]);
    expect(walk(named, { type: "under", categories: ["x".repeat(61)] })).toBe(named);
  });
  it("the core walkthrough's plan arranges nothing but the skill's own place (UAT finding 28)", async () => {
    await fc.assert(
      fc.property(completed, (w) => {
        const { skill, skillOf } = w.answers;
        expect(plan(w.answers, PLAYER, () => "x").arrange).toEqual(
          skill !== undefined && skillOf !== undefined ? [{ kind: "category-placed", category: skill, parent: skillOf }] : []
        );
      })
    );
  });
});

describe("what a task is part of (O14, ADR-0048)", () => {
  const items = (w: Walk) => plan(w.answers, PLAYER, () => "x").items.map((i) => [i.name, i.category, i.subCategory]);

  it("Cello, then Practice in two parts: both under Cello (Ryan's phone run, UAT finding 22)", () => {
    const w = run([
      { type: "walk" },
      { type: "skill", name: "Cello" },
      { type: "skip" },
      { type: "practice", name: "Practice" },
      { type: "often", often: "daily" },
      { type: "shape", inParts: true },
      { type: "parts", parts: [{ name: "Morning practice", time: { hour: 10, minute: 0 } }, { name: "Evening practice" }] },
      { type: "what", kind: "none" },
    ]);
    expect(w.step).toBe("review");
    expect(items(w)).toEqual([
      ["Morning practice", "Cello", "Practice"],
      ["Evening practice", "Cello", "Practice"],
    ]);
  });

  it("no category is ever named after a task: it's the skill, the effort, what was chosen, or General", async () => {
    await fc.assert(
      fc.property(reachable, (w) => {
        const a = w.answers;
        const allowed = [a.skill, a.effort, a.partOf, "General"].filter((c) => c !== undefined);
        for (const [, category] of items(w)) expect(allowed).toContain(category);
      })
    );
  });

  it("skipping what it's part of after having answered puts it in General", () => {
    const at = run([{ type: "walk" }, { type: "no-skill" }, { type: "what", kind: "task" }, { type: "task", name: "Walk the puppy" }, { type: "part-of", category: "farm" }]);
    const w = run([{ type: "back" }, { type: "skip" }, { type: "often", often: "weekly" }], at);
    expect(items(w)).toEqual([["Walk the puppy", "General", undefined]]);
  });

  it("a video beside a named practice is an item of its own, and asks what it's part of", () => {
    const w = run([
      { type: "walk" }, { type: "skill", name: "Cello" }, { type: "skip" }, { type: "practice", name: "Scales" }, { type: "often", often: "weekly" },
      { type: "what", kind: "video" }, { type: "video", id: ID }, { type: "range" },
    ]);
    expect(w.step).toBe("part-of");
    expect(items(walk(w, { type: "part-of", category: "Cello" }))).toEqual([
      ["Scales", "Cello", undefined],
      ["Video practice", "Cello", undefined],
    ]);
  });

  it("Ukulele is part of Music; a skill already in use isn't asked, and none is part of itself (UAT finding 28)", () => {
    const named = run([{ type: "walk" }, { type: "skill", name: "Ukulele" }]);
    expect(named.step).toBe("skill-of");
    const under = walk(named, { type: "part-of", category: "Music" });
    expect([under.step, under.answers.skillOf]).toEqual(["skill-do", "Music"]);
    expect(walk(named, { type: "part-of", category: "Ukulele" }).answers.skillOf).toBeUndefined();
    const again = walk(walk(walk(under, { type: "back" }), { type: "back" }), { type: "skill", name: "Cello", inUse: true });
    expect([again.step, again.answers.skillOf]).toEqual(["skill-do", undefined]);
  });
});
