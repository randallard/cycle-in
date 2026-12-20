/** Stories O1–O3 (docs/stories.md, Epic O; ADR-0024): the QuickStart walkthrough.
 *
 * Where the walkthrough is (its step, the answers so far, and the way back) is one value changed
 * only by `walk`. What it adds is `plan(answers)`, a pure function: the same item seeds and loop
 * steps the add form and C2 already write, so the walkthrough puts nothing new in the log.
 *
 * A video becomes a one-step show (step `part`) looped by C2's `loop-step-set`, whose player link is
 * branching-video's `?v=` link (its ADR-0042). Nothing needs publishing. */
import { GENERAL } from "./categories";
import type { Cadence, ItemSeed } from "./types";

export type Often = Cadence["kind"];

/** One part of a task, such as "set out a glass of water" at 21:00. */
export interface Part {
  name: string;
  time?: { hour: number; minute: number } | undefined;
}

export interface VideoAnswer {
  id: string;
  start?: number;
  end?: number;
}

/** How a background was chosen at the first step (story M3); absent until one is. */
export type BackgroundHow = "upload" | "example" | "search";

export interface Answers {
  background?: BackgroundHow;
  /** Story O14 (ADR-0048): a skill is a category. `practice` is what's done for it; without one,
   * the skill is an item of its own name. */
  skill?: string;
  practice?: string;
  /** What the skill is under ("Ukulele" under "Music"). Absent: skipped, or it was already in use. */
  skillOf?: string;
  skillOften: Often;
  skillInParts: boolean;
  skillParts: Part[];
  kind?: "task" | "video" | "none";
  task?: string;
  taskOften: Often;
  inParts: boolean;
  parts: Part[];
  /** Story O14: the category the task or video is part of. Absent: skipped, so General. */
  partOf?: string;
  video?: VideoAnswer;
  /** Story O9: the effort being started, and the categories already in use to put under it. */
  effort?: string;
  under: string[];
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
  | "skill"
  | "skill-of"
  | "skill-do"
  | "skill-often"
  | "skill-shape"
  | "skill-parts"
  | "what"
  | "task"
  | "part-of"
  | "task-often"
  | "task-shape"
  | "task-parts"
  | "video"
  | "video-part"
  | "review"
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
  /** `inUse`: the shell knows the category exists already, so what it's part of isn't asked. */
  | { type: "skill"; name: string; inUse?: boolean }
  | { type: "no-skill" }
  /** Story O14: what's done for the skill (Skip leaves the skill an item of its own name). */
  | { type: "practice"; name: string }
  /** Story O14: what the skill, task or video is part of. Skip leaves a skill on its own, and puts
   * the others in General. */
  | { type: "part-of"; category: string }
  | { type: "often"; often: Often }
  | { type: "what"; kind: "task" | "video" | "none" }
  | { type: "task"; name: string }
  | { type: "shape"; inParts: boolean }
  | { type: "parts"; parts: Part[] }
  | { type: "video"; id: string }
  | { type: "range"; start?: number | undefined; end?: number | undefined }
  /** `askBackup`: story O7, the shell knows whether a backup plan is wanted (items were added and
   * none is chosen); then the walkthrough asks for one before it's done. */
  | { type: "confirm"; askBackup?: boolean }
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
  answers: { skillOften: "daily", skillInParts: false, skillParts: [], taskOften: "daily", inParts: false, parts: [], under: [] },
  back: [],
};

/** Where the walkthrough starts: story M3's background step first, unless this device already has a
 * photo, when it starts at the welcome. */
export function beginWalk(hasPhoto: boolean): Walk {
  return hasPhoto ? startWalk : { ...startWalk, step: "background" };
}

/** Story O9: starting an effort opens straight on naming it, with no background or welcome. Its
 * tasks are the walkthrough's own task steps ("Go straight to tasks"); "Research it first" joins
 * with R1. */
export const startEffort: Walk = { ...startWalk, step: "effort" };

/** Steps the walkthrough can't leave by answering: it has finished or been put away. */
export function finished(w: Walk): boolean {
  return w.step === "done" || w.step === "closed";
}

const name = (s: string, max: number): string | undefined => {
  const t = s.trim();
  return t === "" || t.length > max ? undefined : t;
};

const validTime = (t: Part["time"]): boolean =>
  t === undefined ||
  (Number.isInteger(t.hour) && Number.isInteger(t.minute) && t.hour >= 0 && t.hour < 24 && t.minute >= 0 && t.minute < 60);

const validRange = (start: number | undefined, end: number | undefined): boolean => {
  const ok = (n: number | undefined) => n === undefined || (Number.isFinite(n) && n >= 0);
  return ok(start) && ok(end) && !(end !== undefined && end <= (start ?? 0));
};

/** A task's or a practice's parts as answered, or undefined if they aren't valid. */
function validParts(given: readonly Part[], inParts: boolean): Part[] | undefined {
  if (given.length === 0 || (!inParts && given.length !== 1)) return undefined;
  const parts: Part[] = [];
  for (const p of given) {
    const n = name(p.name, MAX_NAME);
    if (n === undefined || !validTime(p.time)) return undefined;
    parts.push(p.time === undefined ? { name: n } : { name: n, time: p.time });
  }
  return parts;
}

/** The video goes on the skill's own item: a skill, with nothing named to do for it. */
const videoIsSkill = (a: Answers): boolean => a.skill !== undefined && a.practice === undefined;

/** UAT #17: a photo of one's own, or one found, asks where its subject is; an example knows. */
const afterPhoto = (how: BackgroundHow): Step => (how === "example" ? "welcome" : "bg-subject");

function go(w: Walk, step: Step, answers: Answers = w.answers): Walk {
  return { step, answers, back: [...w.back, w.step] };
}

/** The walkthrough's one reducer. An answer that doesn't fit the step, or isn't valid, changes
 * nothing. Going back keeps every answer, so a step shows what was said there last. */
export function walk(w: Walk, a: WalkAction): Walk {
  if (a.type === "close") return finished(w) ? w : { ...w, step: "closed" };
  if (a.type === "back") {
    // Story O7: by the backup step the items are written, so there's no going back over them.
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
      if (a.type === "walk") return go(w, "skill");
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
      return go(w, "task", { ...ans, under, kind: "task" });
    }
    case "skill":
      if (a.type === "no-skill") {
        const rest: Answers = { ...ans };
        delete rest.skill;
        delete rest.practice;
        delete rest.skillOf;
        return go(w, "what", rest);
      }
      if (a.type === "skill") {
        const skill = name(a.name, MAX_CATEGORY);
        if (skill === undefined) return w;
        if (a.inUse !== true) return go(w, "skill-of", { ...ans, skill });
        const rest: Answers = { ...ans, skill };
        delete rest.skillOf;
        return go(w, "skill-do", rest);
      }
      return w;
    case "skill-of": {
      const skillOf = a.type === "part-of" ? name(a.category, MAX_CATEGORY) : undefined;
      if (a.type !== "skip" && skillOf === undefined) return w;
      const rest: Answers = { ...ans };
      delete rest.skillOf;
      // A skill can't be part of itself: that's the same as standing on its own.
      return go(w, "skill-do", skillOf === undefined || skillOf === ans.skill ? rest : { ...rest, skillOf });
    }
    case "skill-do": {
      if (a.type === "skip") {
        const rest: Answers = { ...ans };
        delete rest.practice;
        return go(w, "skill-often", rest);
      }
      if (a.type !== "practice") return w;
      const practice = name(a.name, MAX_CATEGORY);
      return practice === undefined ? w : go(w, "skill-often", { ...ans, practice, skillParts: practice === ans.practice ? ans.skillParts : [] });
    }
    case "skill-often":
      if (a.type !== "often") return w;
      // As for a task: a time of day is daily only, so any other cadence is one part, untimed.
      if (ans.practice === undefined || a.often !== "daily") {
        return go(w, "what", { ...ans, skillOften: a.often, skillInParts: false, skillParts: [{ name: ans.practice ?? ans.skill ?? "" }] });
      }
      return go(w, "skill-shape", { ...ans, skillOften: a.often });
    case "skill-shape":
      return a.type === "shape" ? go(w, "skill-parts", { ...ans, skillInParts: a.inParts }) : w;
    case "skill-parts": {
      const skillParts = a.type === "parts" ? validParts(a.parts, ans.skillInParts) : undefined;
      return skillParts === undefined ? w : go(w, "what", { ...ans, skillParts });
    }
    case "what":
      if (a.type !== "what") return w;
      return go(w, a.kind === "task" ? "task" : a.kind === "video" ? "video" : "review", { ...ans, kind: a.kind });
    case "task": {
      // Story O9: an effort can start with no task yet.
      if (a.type === "skip" && ans.effort !== undefined) return go(w, "review", { ...ans, kind: "none" });
      if (a.type !== "task") return w;
      const task = name(a.name, MAX_CATEGORY);
      // Story O9: an effort's first task is part of the effort, so there's nothing to ask.
      return task === undefined ? w : go(w, ans.effort !== undefined ? "task-often" : "part-of", { ...ans, task, parts: task === ans.task ? ans.parts : [] });
    }
    case "part-of": {
      const on = ans.kind === "video" ? "review" : "task-often";
      if (a.type === "skip") {
        const rest: Answers = { ...ans };
        delete rest.partOf;
        return go(w, on, rest);
      }
      if (a.type !== "part-of") return w;
      const partOf = name(a.category, MAX_CATEGORY);
      return partOf === undefined ? w : go(w, on, { ...ans, partOf });
    }
    case "task-often":
      if (a.type !== "often") return w;
      // A time of day is daily only (Cadence.atTime), so any other cadence is one part, untimed.
      if (a.often !== "daily") {
        return go(w, "review", { ...ans, taskOften: a.often, inParts: false, parts: [{ name: ans.task ?? "" }] });
      }
      return go(w, "task-shape", { ...ans, taskOften: a.often });
    case "task-shape":
      return a.type === "shape" ? go(w, "task-parts", { ...ans, inParts: a.inParts }) : w;
    case "task-parts": {
      const parts = a.type === "parts" ? validParts(a.parts, ans.inParts) : undefined;
      return parts === undefined ? w : go(w, "review", { ...ans, parts });
    }
    case "video":
      return a.type === "video" && youtubeId(a.id) === a.id ? go(w, "video-part", { ...ans, video: { id: a.id } }) : w;
    case "video-part": {
      if (a.type !== "range" || ans.video === undefined || !validRange(a.start, a.end)) return w;
      const video: VideoAnswer = { id: ans.video.id };
      if (a.start !== undefined && a.start > 0) video.start = a.start;
      if (a.end !== undefined) video.end = a.end;
      // A skill with nothing named for it is the video's own item, as before O14; otherwise ask.
      return go(w, videoIsSkill(ans) ? "review" : "part-of", { ...ans, video });
    }
    case "review":
      return a.type === "confirm" ? go(w, a.askBackup === true ? "backup" : "done") : w;
    case "backup":
      // Story O7: Back up now, or Not now (skip); either way the walkthrough is done.
      return a.type === "backed-up" || a.type === "skip" ? go(w, "done") : w;
    case "done":
    case "closed":
      return w;
  }
}

// ── What the answers add ─────────────────────────────────────────────────────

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

/** The items and loops the answers add. Only the branch last chosen at "what" counts: an answer
 * kept from a branch that was backed out of adds nothing. */
export function plan(a: Answers, playerBase: string, newId: () => string): Planned {
  const items: ItemSeed[] = [];
  const loops: Planned["loops"] = [];
  const arrange: Arrangement[] = [];
  if (a.effort !== undefined) {
    arrange.push({ kind: "category-labeled", category: a.effort, label: "effort" });
    for (const c of a.under) arrange.push({ kind: "category-placed", category: c, parent: a.effort });
  }
  if (a.skill !== undefined && a.skillOf !== undefined) {
    arrange.push({ kind: "category-placed", category: a.skill, parent: a.skillOf });
  }
  // One item per part. In parts, what they're parts of is kept as the sub-category ("Practice", in
  // Cello), so its name isn't lost.
  const addParts = (parts: readonly Part[], often: Often, category: string, whole: string | undefined): void => {
    for (const p of parts) {
      items.push({
        id: newId(),
        name: p.name,
        category,
        ...(whole !== undefined && whole !== category ? { subCategory: whole } : {}),
        cadence: { kind: often, ...(often === "daily" && p.time !== undefined ? { atTime: p.time } : {}) },
      });
    }
  };
  const addVideo = (v: VideoAnswer, title: string, category: string, often: Often): void => {
    const id = newId();
    items.push({
      id,
      name: title,
      category,
      cadence: { kind: often },
      bvSource: {
        showId: `youtube-${v.id}`,
        showTitle: title,
        steps: [{ nodeId: PART_NODE, title: "Practice part", videoId: v.id, ...rangeOf(v) }],
      },
    });
    loops.push({ itemId: id, nodeId: PART_NODE, playerUrl: partLink(playerBase, v, title) });
  };
  const video = a.kind === "video" ? a.video : undefined;

  if (a.skill !== undefined) {
    if (a.practice !== undefined) addParts(a.skillParts, a.skillOften, a.skill, a.skillInParts ? a.practice : undefined);
    else if (video !== undefined) addVideo(video, a.skill, a.skill, a.skillOften);
    else items.push({ id: newId(), name: a.skill, category: a.skill, cadence: { kind: a.skillOften } });
  }
  if (video !== undefined && !videoIsSkill(a)) addVideo(video, "Video practice", a.partOf ?? GENERAL, "daily");
  if (a.kind === "task" && a.task !== undefined) {
    addParts(a.parts, a.taskOften, a.effort ?? a.partOf ?? GENERAL, a.inParts ? a.task : undefined);
  }
  return { items, arrange, loops };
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
