// Story O8: the What next? card, the quick starts to branch into after the core QuickStart. Pure:
// which ones to offer, which are done, and when the card shows on the board.
import type { State } from "./types";

export type QuickStartId = "effort" | "device" | "site" | "share";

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
}

/** In the order the card lists them (Ryan, 2026-12-14; stories O9–O12). */
export const QUICK_STARTS: readonly QuickStartInfo[] = [
  { id: "effort", title: "Start an effort", blurb: "Something bigger to work on, with your skills and tasks under it.", minutes: 3, built: true },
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

/** The card's entries: the built quick starts, each ticked if done. Where the log can tell, it says
 * (an effort exists, B2); otherwise this device's setting does. */
export function whatNext(state: State, s: WhatNextSettings): WhatNextEntry[] {
  return QUICK_STARTS.filter((q) => q.built).map((q) => ({ ...q, done: quickStartDone(q.id, state, s) }));
}

/** Whether a quick start is done: from the log where it can tell, else this device's setting. */
export function quickStartDone(id: QuickStartId, state: State, s: WhatNextSettings): boolean {
  if (s.done.includes(id)) return true;
  if (id === "effort") return Object.values(state.categories.byName).some((c) => c.label === "effort");
  if (id === "site") return state.site !== undefined; // W1: the address is in the log
  return false;
}

/** On the board: once there's something in rotation, until it's put away or everything on it is done. */
export function showWhatNext(state: State, s: WhatNextSettings): boolean {
  const entries = whatNext(state, s);
  const hasItems = Object.values(state.items).some((i) => !i.archived);
  return hasItems && !s.dismissed && entries.length > 0 && entries.some((e) => !e.done);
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
export const SITE_STEPS = ["intro", "template", "pages", "address", "settings", "ready"] as const;
export type SiteStep = (typeof SITE_STEPS)[number];

/** The quick starts that are a few screens of steps (O10, O11), rather than the walkthrough. */
export type Guide = { id: "device"; steps: DeviceStep[] } | { id: "site"; steps: SiteStep[] };
