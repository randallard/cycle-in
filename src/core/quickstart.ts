/** The QuickStart walkthrough (docs/stories.md, Epic O; ADR-0024, ADR-0064).
 *
 * It asks what you do, how often, and what it's part of, adds that, and offers another. Where it is (its step,
 * the answers so far, and the way back) is one value changed only by `walk`. `written` says what a step puts in
 * the log: the same events Add item, C2 and the arrange form already write.
 *
 * A video becomes a one-step show (step `part`) looped by C2's `loop-step-set`, whose player link is
 * branching-video's `?v=` link (its ADR-0042). Nothing needs publishing. */
import { GENERAL } from "./categories";
import type { Cadence, ItemSeed } from "./types";

export interface VideoAnswer {
  id: string;
  start?: number;
  end?: number;
}

/** One thing to keep up with, as it's added. */
export interface Thing {
  name: string;
  category: string;
  cadence: Cadence;
  video?: VideoAnswer;
}

/** How a background was chosen at the first step (story M3); absent until one is. */
export type BackgroundHow = "upload" | "example" | "search";

export interface Answers {
  background?: BackgroundHow;
  /** The thing being asked about. */
  name?: string;
  video?: VideoAnswer;
  cadence: Cadence;
  /** What it's part of. After one is added, the next starts with the same. */
  partOf?: string;
  /** What's been added so far, which is in the log already. */
  added: Thing[];
  /** Story O9: the effort being started, and the categories already in use to put under it. */
  effort?: string;
  under: string[];
  /** The effort is in the log. */
  effortAdded: boolean;
}

export type Step =
  | "background"
  | "bg-examples"
  | "bg-search"
  /** UAT #17: where an uploaded or found photo's subject is. Examples come with theirs. */
  | "bg-subject"
  | "welcome"
  | "effort"
  | "effort-under"
  | "thing"
  | "video"
  | "video-part"
  | "often"
  | "part-of"
  | "added"
  | "backup"
  | "done"
  | "closed";

export interface Walk {
  step: Step;
  answers: Answers;
  /** The steps behind this one, most recent last. */
  back: Step[];
}

export type WalkAction =
  | { type: "walk" }
  | { type: "skip" }
  /** Story M3: open the examples or the search. */
  | { type: "background"; how: "example" | "search" }
  /** Story M3: a background was added (by the shell); the walkthrough goes on. */
  | { type: "bg-chosen"; how: BackgroundHow }
  /** UAT #17: the subject is set, or left in the centre. */
  | { type: "bg-subject-done" }
  | { type: "thing"; name: string }
  /** It's a YouTube video, so its link is asked for instead. */
  | { type: "is-video" }
  | { type: "video"; id: string; name: string }
  | { type: "range"; start?: number | undefined; end?: number | undefined }
  | { type: "often"; cadence: Cadence }
  /** Adds it. No category is General (ADR-0048). */
  | { type: "part-of"; category: string }
  | { type: "another" }
  /** `askBackup`: story O7, the shell knows whether a backup plan is wanted (something was added and none is
   * chosen); then the walkthrough asks for one before it's done. */
  | { type: "enough"; askBackup?: boolean }
  /** Story O7: a backup was made from the walkthrough's last step. */
  | { type: "backed-up" }
  | { type: "back" }
  | { type: "close" }
  /** Story O9: name the effort, then choose what goes under it. */
  | { type: "effort"; name: string }
  | { type: "under"; categories: string[] };

export const MAX_NAME = 120;
export const MAX_CATEGORY = 60;

export const startWalk: Walk = {
  step: "welcome",
  answers: { cadence: { kind: "daily" }, added: [], under: [], effortAdded: false },
  back: [],
};

/** Where the walkthrough starts: story M3's background step first, unless this device already has a
 * photo, when it starts at the welcome. */
export function beginWalk(hasPhoto: boolean): Walk {
  return hasPhoto ? startWalk : { ...startWalk, step: "background" };
}

/** Story O9: starting an effort opens straight on naming it, with no background or welcome. */
export const startEffort: Walk = { ...startWalk, step: "effort" };

/** Steps the walkthrough can't leave by answering: it has finished or been put away. */
export function finished(w: Walk): boolean {
  return w.step === "done" || w.step === "closed";
}

const name = (s: string, max: number): string | undefined => {
  const t = s.trim();
  return t === "" || t.length > max ? undefined : t;
};

const validRange = (start: number | undefined, end: number | undefined): boolean => {
  const ok = (n: number | undefined) => n === undefined || (Number.isFinite(n) && n >= 0);
  return ok(start) && ok(end) && !(end !== undefined && end <= (start ?? 0));
};

/** UAT #17: a photo of one's own, or one found, asks where its subject is; an example knows. */
const afterPhoto = (how: BackgroundHow): Step => (how === "example" ? "welcome" : "bg-subject");

function go(w: Walk, step: Step, answers: Answers = w.answers): Walk {
  return { step, answers, back: [...w.back, w.step] };
}

/** It's added, and in the log from here, so there's no going back over it. */
function add(ans: Answers, category: string): Walk {
  const { name: what, video } = ans;
  const rest: Answers = { ...ans };
  delete rest.name;
  delete rest.video;
  const thing: Thing | undefined = what !== undefined ? { name: what, category, cadence: ans.cadence, ...(video !== undefined ? { video } : {}) } : undefined;
  return {
    step: "added",
    answers: { ...rest, cadence: { kind: "daily" }, partOf: category, added: thing !== undefined ? [...ans.added, thing] : ans.added, effortAdded: ans.effort !== undefined },
    back: [],
  };
}

/** The walkthrough's one reducer. An answer that doesn't fit the step, or isn't valid, changes
 * nothing. Going back keeps every answer, so a step shows what was said there last. */
export function walk(w: Walk, a: WalkAction): Walk {
  if (a.type === "close") return finished(w) ? w : { ...w, step: "closed" };
  if (a.type === "back") {
    // Story O7: by the backup step everything is added, so there's no going back over it.
    if (finished(w) || w.step === "backup" || w.back.length === 0) return w;
    const back = w.back.slice(0, -1);
    const step = w.back[w.back.length - 1] ?? "welcome";
    return { ...w, step, back };
  }
  const ans = w.answers;
  switch (w.step) {
    case "background":
      if (a.type === "background") return go(w, a.how === "example" ? "bg-examples" : "bg-search");
      if (a.type === "bg-chosen") return go(w, afterPhoto(a.how), { ...ans, background: a.how });
      // Skip goes on to the welcome; it doesn't close the walkthrough.
      if (a.type === "skip") return go(w, "welcome");
      return w;
    case "bg-examples":
    case "bg-search":
      return a.type === "bg-chosen" ? go(w, afterPhoto(a.how), { ...ans, background: a.how }) : w;
    case "bg-subject":
      // Skip leaves the subject in the centre, as it was added.
      return a.type === "bg-subject-done" || a.type === "skip" ? go(w, "welcome") : w;
    case "welcome":
      if (a.type === "walk") return go(w, "thing");
      if (a.type === "skip") return { ...w, step: "closed" };
      return w;
    case "effort": {
      if (a.type !== "effort") return w;
      const effort = name(a.name, MAX_CATEGORY);
      return effort === undefined ? w : go(w, "effort-under", { ...ans, effort });
    }
    case "effort-under": {
      if (a.type !== "under") return w;
      const under: string[] = [];
      for (const c of a.categories) {
        const n = name(c, MAX_CATEGORY);
        if (n === undefined) return w;
        if (n !== ans.effort && !under.includes(n)) under.push(n);
      }
      return go(w, "thing", { ...ans, under });
    }
    case "thing": {
      if (a.type === "is-video") return go(w, "video");
      const rest: Answers = { ...ans };
      delete rest.video;
      delete rest.name;
      // Story O9: an effort can start with nothing to do for it yet.
      if (a.type === "skip" && ans.effort !== undefined && !ans.effortAdded) return add(rest, ans.effort);
      if (a.type !== "thing") return w;
      const what = name(a.name, MAX_NAME);
      return what === undefined ? w : go(w, "often", { ...rest, name: what });
    }
    case "video": {
      if (a.type !== "video" || youtubeId(a.id) !== a.id) return w;
      const what = name(a.name, MAX_NAME);
      return what === undefined ? w : go(w, "video-part", { ...ans, name: what, video: { id: a.id } });
    }
    case "video-part": {
      if (a.type !== "range" || ans.video === undefined || !validRange(a.start, a.end)) return w;
      const video: VideoAnswer = { id: ans.video.id };
      if (a.start !== undefined && a.start > 0) video.start = a.start;
      if (a.end !== undefined) video.end = a.end;
      return go(w, "often", { ...ans, video });
    }
    case "often":
      if (a.type !== "often") return w;
      // Story O9: what's done for an effort is part of the effort, so there's nothing to ask.
      return ans.effort !== undefined ? add({ ...ans, cadence: a.cadence }, ans.effort) : go(w, "part-of", { ...ans, cadence: a.cadence });
    case "part-of": {
      if (a.type !== "part-of") return w;
      const category = a.category.trim() === "" ? GENERAL : name(a.category, MAX_CATEGORY);
      return category === undefined ? w : add(ans, category);
    }
    case "added":
      if (a.type === "another") return go(w, "thing");
      if (a.type === "enough") return go(w, a.askBackup === true ? "backup" : "done");
      return w;
    case "backup":
      // Story O7: Back up now, or Not now (skip); either way the walkthrough is done.
      return a.type === "backed-up" || a.type === "skip" ? go(w, "done") : w;
    case "done":
    case "closed":
      return w;
  }
}

// ── What it writes ───────────────────────────────────────────────────────────

/** Story O9: what starting an effort says about category names (B2's events, as its arrange form
 * writes them): the effort's label, and what goes under it. */
export type Arrangement =
  | { kind: "category-labeled"; category: string; label: "effort" }
  | { kind: "category-placed"; category: string; parent: string };

export interface Planned {
  items: ItemSeed[];
  /** Written before the items (story O9). */
  arrange: Arrangement[];
  /** C2's loop steps, written after the items they loop. */
  loops: { itemId: string; nodeId: string; playerUrl: string }[];
}

/** The step id of a video's one step, as branching-video's `?v=` show names it. */
export const PART_NODE = "part";

/** branching-video's `?v=` link for a video and range (its ADR-0042), without `loop`, which C2's
 * `loopLink` adds. */
export function partLink(playerBase: string, v: VideoAnswer, title: string): string {
  const q = new URLSearchParams({ v: v.id });
  if (v.start !== undefined) q.set("start", String(v.start));
  if (v.end !== undefined) q.set("end", String(v.end));
  q.set("title", title);
  return `${playerBase}?${q.toString()}`;
}

/** What going from one step to the next puts in the log (ADR-0064): the thing just added, and the effort the
 * first time. Undefined for every other step, so nothing half said is ever written. */
export function written(before: Walk, after: Walk, playerBase: string, newId: () => string): Planned | undefined {
  const [was, now] = [before.answers, after.answers];
  const thing = now.added.length > was.added.length ? now.added.at(-1) : undefined;
  const effort = now.effortAdded && !was.effortAdded ? now.effort : undefined;
  if (thing === undefined && effort === undefined) return undefined;
  const out: Planned = { items: [], arrange: [], loops: [] };
  if (effort !== undefined) {
    out.arrange.push({ kind: "category-labeled", category: effort, label: "effort" });
    for (const c of now.under) out.arrange.push({ kind: "category-placed", category: c, parent: effort });
  }
  if (thing !== undefined) {
    const { name: title, category, cadence, video: v } = thing;
    const id = newId();
    out.items.push({
      id,
      name: title,
      category,
      cadence,
      ...(v !== undefined
        ? { bvSource: { showId: `youtube-${v.id}`, showTitle: title, steps: [{ nodeId: PART_NODE, title: "Practice part", videoId: v.id, ...rangeOf(v) }] } }
        : {}),
    });
    if (v !== undefined) out.loops.push({ itemId: id, nodeId: PART_NODE, playerUrl: partLink(playerBase, v, title) });
  }
  return out;
}

function rangeOf(v: VideoAnswer): { start?: number; end?: number } {
  return {
    ...(v.start !== undefined ? { start: v.start } : {}),
    ...(v.end !== undefined ? { end: v.end } : {}),
  };
}

// ── Reading what was typed ───────────────────────────────────────────────────

const BARE_ID = /^[A-Za-z0-9_-]{11}$/;

/** The video id in a YouTube link (watch, youtu.be, shorts, embed, live) or a bare id; undefined
 * for anything else. */
export function youtubeId(input: string): string | undefined {
  const s = input.trim();
  if (BARE_ID.test(s)) return s;
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    return undefined;
  }
  const host = u.hostname.replace(/^(www|m|music)\./, "");
  let id: string | undefined;
  if (host === "youtu.be") id = u.pathname.split("/")[1];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const v = u.searchParams.get("v");
    if (v !== null) id = v;
    else {
      const parts = u.pathname.split("/").filter(Boolean);
      const i = parts.findIndex((p) => ["embed", "shorts", "live", "v"].includes(p));
      id = i >= 0 ? parts[i + 1] : undefined;
    }
  }
  return id !== undefined && BARE_ID.test(id) ? id : undefined;
}

const SECONDS = /^\d+(\.\d+)?$/;
const MIN_SEC = /^(\d+):([0-5]?\d(\.\d+)?)$/;

/** A time typed as seconds (`75`) or minutes and seconds (`1:15`), in seconds. Undefined for
 * anything else; an empty field is "not given", which the caller handles. */
export function parseTime(text: string): number | undefined {
  const s = text.trim();
  if (SECONDS.test(s)) return Number(s);
  const m = MIN_SEC.exec(s);
  return m ? Number(m[1]) * 60 + Number(m[2]) : undefined;
}
