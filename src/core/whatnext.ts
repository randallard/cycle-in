// Story O8: the What next? card, the quick starts to branch into after the core QuickStart. Pure:
// which ones to offer, which are done, and when the card shows on the board.
import type { ItemState, State } from "./types";

export type QuickStartId = "effort" | "research" | "device" | "site" | "post" | "shared-site" | "join" | "share-items" | "share";

export interface QuickStartInfo {
  id: QuickStartId;
  title: string;
  blurb: string;
  /** About how long it takes, in minutes. */
  minutes: number;
  /** Said before it's started, e.g. what it needs. */
  needs?: string;
  /** Built yet. Quick starts that aren't are left off the card. */
  built: boolean;
  /** Offered only once this one is done (story O13: a post needs a site). */
  after?: QuickStartId;
}

/** In the order the card lists them (Ryan, 2026-12-14; stories O9–O12). */
export const QUICK_STARTS: readonly QuickStartInfo[] = [
  { id: "effort", title: "Start an effort", blurb: "Something bigger to work on, with your skills and tasks under it.", minutes: 3, built: true },
  {
    id: "research",
    title: "Research an effort",
    blurb: "Find out what's worth doing before you do it, checked source by source, on a site of its own.",
    minutes: 10,
    needs: "Needs a computer, a free GitHub account and Claude Code.",
    built: true,
    after: "effort",
  },
  {
    id: "device",
    title: "Use it on another device",
    blurb: "Your phone and your computer, moved over with a backup file.",
    minutes: 3,
    built: true,
  },
  {
    id: "site",
    title: "Start your public site",
    blurb: "A site of your own that people can follow.",
    minutes: 15,
    needs: "Best on a computer; needs a free GitHub account.",
    built: true,
  },
  {
    id: "post",
    title: "Publish your first post",
    blurb: "One of your items on your site, seeing exactly what goes public first.",
    minutes: 5,
    built: true,
    after: "site",
  },
  {
    id: "shared-site",
    title: "Share a site with someone",
    blurb: "A site you both post to, each from your own cycle-in, each post signed by whoever wrote it.",
    minutes: 20,
    needs: "Best on a computer; needs a free GitHub account.",
    built: true,
  },
  {
    id: "join",
    title: "Join a shared site",
    blurb: "Someone shared a site with you: post to it from here.",
    minutes: 5,
    needs: "Needs a free GitHub account, and their invitation.",
    built: true,
  },
  {
    id: "share-items",
    title: "Share items with someone, privately",
    blurb: "Chores or anything else you both do. When either of you does one, it's done for both.",
    minutes: 15,
    needs: "Best on a computer; needs a free GitHub account.",
    built: true,
  },
  { id: "share", title: "Share an effort", blurb: "Put an effort's research where you can send people.", minutes: 10, built: false },
];

/** This device's part of the card: quick starts finished here that the log can't show, and whether
 * the card was put away from the board. Settings, kept in `localStorage`. */
export interface WhatNextSettings {
  done: QuickStartId[];
  dismissed: boolean;
}

export const NO_WHAT_NEXT: WhatNextSettings = { done: [], dismissed: false };

export interface WhatNextEntry extends QuickStartInfo {
  done: boolean;
}

/** The card's entries: the built quick starts whose `after` is done, each ticked if done. Where the
 * log can tell, it says (an effort exists, B2); otherwise this device's setting does. */
export function whatNext(state: State, s: WhatNextSettings): WhatNextEntry[] {
  return QUICK_STARTS.filter((q) => q.built && (q.after === undefined || quickStartDone(q.after, state, s))).map((q) => ({
    ...q,
    done: quickStartDone(q.id, state, s),
  }));
}

/** Efforts by name, the ones with no research yet first: which one to start with. */
export function effortsToResearch(state: State): string[] {
  return Object.entries(state.categories.byName)
    .filter(([, c]) => c.label === "effort")
    .sort(([a, x], [b, y]) => Number(x.research !== undefined) - Number(y.research !== undefined) || a.localeCompare(b) || (a < b ? -1 : 1))
    .map(([name]) => name);
}

/** Whether a quick start is done: from the log where it can tell, else this device's setting. */
export function quickStartDone(id: QuickStartId, state: State, s: WhatNextSettings): boolean {
  if (s.done.includes(id)) return true;
  if (id === "effort") return Object.values(state.categories.byName).some((c) => c.label === "effort");
  if (id === "research") return Object.values(state.categories.byName).some((c) => c.research !== undefined); // ADR-0068
  if (id === "site") return state.site !== undefined; // W1: the address is in the log
  if (id === "share-items") return state.sharing !== undefined; // S2: the private repo is in the log
  if (id === "post") return state.posts.length > 0; // W2: a post-published event
  return false;
}

/** On the board, an empty one too, until it's put away or everything on it is done. */
export function showWhatNext(state: State, s: WhatNextSettings): boolean {
  const entries = whatNext(state, s);
  return !s.dismissed && entries.some((e) => !e.done);
}

const IDS: readonly QuickStartId[] = QUICK_STARTS.map((q) => q.id);

/** Read the stored settings; anything that isn't them reads as none. */
export function parseWhatNext(text: string | null | undefined): WhatNextSettings {
  if (text === null || text === undefined) return NO_WHAT_NEXT;
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    return NO_WHAT_NEXT;
  }
  if (typeof v !== "object" || v === null) return NO_WHAT_NEXT;
  const done: unknown = Reflect.get(v, "done");
  const dismissed: unknown = Reflect.get(v, "dismissed");
  return {
    done: Array.isArray(done) ? IDS.filter((id) => done.includes(id)) : [],
    dismissed: dismissed === true,
  };
}

/** Story O10: moving to another device, a few screens of steps; the position is an index. */
export const DEVICE_STEPS = ["backup", "other", "photos", "after"] as const;
export type DeviceStep = (typeof DEVICE_STEPS)[number];

/** Story O11: starting your public site (W1), step by step. */
/** W11: the last, optional, gives this device a key so Publish is one tap. */
export const SITE_STEPS = ["intro", "template", "pages", "address", "settings", "ready", "key"] as const;
/** Story W18 (ADR-0056): sharing a site is O11 in a free organization, then inviting your partner. */
export const SHARE_STEPS = ["share-intro", "org", "template", "pages", "address", "settings", "ready", "key", "invite"] as const;
/** Story W18 (ADR-0057): joining one is saying which site, your name, and your key. */
export const JOIN_STEPS = ["join-intro", "address", "key"] as const;
export type SiteStep = (typeof SITE_STEPS)[number] | (typeof SHARE_STEPS)[number] | (typeof JOIN_STEPS)[number];

/** Story O13: publishing a first post is one screen, choosing what to publish; W2's own publish
 * form takes it from there. */
export const POST_STEPS = ["pick"] as const;
export type PostStep = (typeof POST_STEPS)[number];

/** The quick starts that are a few screens of steps (O10, O11, O13), rather than the walkthrough. */
export type Guide = { id: "device"; steps: DeviceStep[] } | { id: "site"; steps: SiteStep[] } | { id: "post"; steps: PostStep[] };

/** Story O13: what to offer for a first post. Items in rotation, the most recently checked in
 * first (they have the most to say), then the rest by name; at most `max`. */
export function postCandidates(state: State, max = 8): ItemState[] {
  const last = new Map<string, number>();
  for (const l of state.logEntries) {
    const t = Date.parse(l.at);
    if (l.itemId === undefined || Number.isNaN(t)) continue;
    if (t > (last.get(l.itemId) ?? -Infinity)) last.set(l.itemId, t);
  }
  return Object.values(state.items)
    .filter((i) => !i.archived)
    .sort((a, b) => {
      const la = last.get(a.id) ?? -Infinity;
      const lb = last.get(b.id) ?? -Infinity;
      if (la !== lb) return la < lb ? 1 : -1;
      return a.name.localeCompare(b.name) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    })
    .slice(0, max);
}

/** A guided quick start in progress, as kept in this browser so a phone that drops the page while
 * you're on GitHub picks up on the same step (W18). What was said on screen isn't kept. */
export type KeptGuide = Guide & { at: number; slot?: string; choose?: boolean; mode?: "share" | "join"; org?: string; prefill?: { owner: string; repo: string } };

const STEP_LISTS: readonly { id: Guide["id"]; mode?: "share" | "join"; steps: readonly string[] }[] = [
  { id: "device", steps: DEVICE_STEPS },
  { id: "site", steps: SITE_STEPS },
  { id: "site", mode: "share", steps: SHARE_STEPS },
  { id: "site", mode: "join", steps: JOIN_STEPS },
  { id: "post", steps: POST_STEPS },
];

const NAMEISH = /^[A-Za-z0-9._-]{1,100}$/;

/** A kept guide read back: exactly one of the known step lists, a step within it, and the rest
 * well formed; anything else is no guide. */
export function parseGuide(text: string | null | undefined): KeptGuide | undefined {
  if (text === null || text === undefined) return undefined;
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (typeof v !== "object" || v === null) return undefined;
  const get = (k: string): unknown => Reflect.get(v, k);
  const id = get("id");
  const mode = get("mode");
  const steps = get("steps");
  const at = get("at");
  const list = STEP_LISTS.find((l) => l.id === id && l.mode === mode);
  if (list === undefined || !Array.isArray(steps) || steps.length !== list.steps.length || steps.some((x, i) => x !== list.steps[i])) return undefined;
  if (typeof at !== "number" || !Number.isInteger(at) || at < 0 || at >= steps.length) return undefined;
  const slot = get("slot");
  const org = get("org");
  const prefill = get("prefill");
  const owner: unknown = typeof prefill === "object" && prefill !== null ? Reflect.get(prefill, "owner") : undefined;
  const repo: unknown = typeof prefill === "object" && prefill !== null ? Reflect.get(prefill, "repo") : undefined;
  // Rebuilt from the known list it matched, so nothing stored reaches the steps themselves.
  const guide: Guide =
    list.id === "device"
      ? { id: "device", steps: [...DEVICE_STEPS] }
      : list.id === "post"
        ? { id: "post", steps: [...POST_STEPS] }
        : { id: "site", steps: list.mode === "share" ? [...SHARE_STEPS] : list.mode === "join" ? [...JOIN_STEPS] : [...SITE_STEPS] };
  return {
    ...guide,
    at,
    ...(list.mode !== undefined ? { mode: list.mode } : {}),
    ...(typeof slot === "string" && /^[a-z0-9-]{1,40}$/.test(slot) ? { slot } : {}),
    ...(get("choose") === true ? { choose: true } : {}),
    ...(typeof org === "string" && NAMEISH.test(org) ? { org } : {}),
    ...(typeof owner === "string" && typeof repo === "string" && NAMEISH.test(owner) && NAMEISH.test(repo) ? { prefill: { owner, repo } } : {}),
  };
}
