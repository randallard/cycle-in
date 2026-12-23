import { emptyCategories, type Categories } from "./categories";
import type { Person, SharedCategory, SharedCheckin, SharedOffer } from "./shared";
import type { Sharing } from "./sharesync";
import type { Site, SiteEntry } from "./site";

/** Story W2: a post on the public site, from its `post-published` event. */
export interface PublishedPost {
  /** Absent for a post about a category (ADR-0049), which `category` then names. */
  itemId?: string;
  category?: string;
  dir: string;
  title: string;
  /** The item's slug on the site. */
  item: string;
  entryId?: string;
  at: string;
  /** Story W11: the commit cycle-in made with this device's key, for the post's build. */
  commit?: string;
  /** Story W20 (ADR-0055): the site's repo address; absent, the first site. */
  site?: string;
}
/** Story W10 (ADR-0051): a post saved, not published, from its latest `post-saved` event. */
export interface SavedPost {
  id: string;
  /** What it's about, as for a published post. */
  itemId?: string;
  category?: string;
  entryId?: string;
  title: string;
  tags: string[];
  video?: string;
  notes: string;
  photos: { id: string; alt: string }[];
  /** Story W20 (ADR-0055): the site picked for it, as its repo's address. */
  site?: string;
  /** When it was last saved. */
  at: string;
}

/** Strict calendar-period cadence (ADR-0003): daily = once per calendar day,
 * weekly = once per calendar week (Monday start), monthly = once per calendar
 * month, one-off = until done once. `atTime` (daily only in v1) makes the item
 * due AT that local time rather than at midnight; the UI shows it orange from
 * then until done. */
export interface Cadence {
  kind: "daily" | "weekly" | "monthly" | "one-off";
  atTime?: { hour: number; minute: number };
  /** A one-off's due date, a day key ("YYYY-MM-DD") (story B3, ADR-0026). Ignored on any other
   * kind: read it only through `dueDate` in `cadence.ts`. */
  due?: string;
  /** How many days before `due` this one-off comes to the top of the board (ADR-0027). Absent means
   * the configured default (`dueSoonDays`). Read it only through `leadDays` in `cadence.ts`. */
  leadDays?: number;
  /** The days a weekly item is for (story B6, ADR-0062), 0 for Sunday; none is any time in the week.
   * Read them only through `weekDays` in `cadence.ts`. */
  days?: readonly number[];
  /** Every one of `days`, each by itself; without it, any one of them in the week. */
  everyDay?: true;
}

/** Every cadence kind, in display order. */
export const CADENCE_KINDS: readonly Cadence["kind"][] = ["daily", "weekly", "monthly", "one-off"];

/** Narrows an untrusted string (a form value) to a cadence kind, instead of asserting it: a
 * cadence is written to the append-only log, so a bad value would be there for good. */
export function isCadenceKind(v: string): v is Cadence["kind"] {
  return CADENCE_KINDS.some((k) => k === v);
}

/** A single step of a branching-video-sourced time-option (ADR-0004): a chosen
 * node with its video coordinates resolved (produced by `bvimport`'s
 * `stepsFromNodes`). */
export interface BvStep {
  nodeId: string;
  title: string;
  videoId?: string;
  start?: number;
  end?: number;
}

/** Provenance + ordered step sequence for a time-option imported from
 * branching-video. `currentNodeId` (on `ItemState`) points at the current
 * step; `steps` is empty for a plain single-node bookmark. */
export interface BvSource {
  showId: string;
  showTitle: string;
  steps: BvStep[];
}

/** Immutable creation-time facts about an item. Everything that changes over
 * time (held/archived/lastDone/cadence...) is derived from events. */
export interface ItemSeed {
  id: string;
  name: string;
  category: string;
  subCategory?: string;
  cadence: Cadence;
  /** Present only for items sourced from a branching-video import. */
  bvSource?: BvSource;
}

/** Current state of an item, derived by the reducer — never stored directly. */
export interface ItemState {
  id: string;
  name: string;
  category: string;
  subCategory?: string;
  cadence: Cadence;
  held: boolean;
  archived: boolean;
  /** Latest effective day ("YYYY-MM-DD") a done was recorded for, if any. */
  lastDoneDay?: string;
  /** Story S4 (ADR-0063): how it's done, in a few words. */
  howto?: string;
  /** Every day it was done, by anyone (story B6): a weekly item with days asks which of them it was. */
  doneDays?: string[];
  /** Story S2: who did it that day, when it was someone else you share it with and not you. */
  lastDoneBy?: Person;
  /** Story S2 (ADR-0059): you share this item, so what you do on it goes to the other person. */
  shared?: true;
  /** Story S3: you stopped sharing it, so its category being shared doesn't share it again. */
  shareStopped?: true;
  /** ISO timestamp of an explicit start that has no matching done yet. */
  startedAt?: string;
  bvSource?: BvSource;
  /** The current step, an id into `bvSource.steps` — starts at the first step
   * and moves via "advance to next step" (`bv-node-advanced`). */
  currentNodeId?: string;
  /** The step starting this time-option opens on a loop, and the show's player link (story C2,
   * ADR-0023). Set by `loop-step-set`, removed by `loop-step-cleared`. */
  loop?: { nodeId: string; playerUrl: string };
}

/** Time actually spent — independent of whether it maps to a scheduled item. */
export interface LogEntryState {
  id: string;
  /** The `time-logged` event that made the entry, and its time. A check-in with neither link
   * nor note shows this time, or the range of the visit it closed (story C5). */
  eventId: string;
  at: string;
  category: string;
  subCategory?: string;
  /** Extra lenses beyond the category (never empty — [] normalizes away). */
  tags?: string[];
  itemId?: string;
  /** The branching-video step (node) a check-in documents; absent otherwise. */
  nodeId?: string;
  /** Day ("YYYY-MM-DD") the time counts toward (retroactive logging allowed). */
  effectiveDay: string;
  minutes?: number;
  reps?: number;
  notes?: string;
  link?: string;
  /** Story T2 (ADR-0029): the values a correction replaced, from the first correction that changed
   * each one; absent when the entry was never corrected. Shown as "1h00 (was 3h00)". */
  was?: { minutes?: number; effectiveDay?: string; category?: string };
}

/** Full derived state: the reducer's output, the only thing the UI reads. */
export interface State {
  items: Record<string, ItemState>;
  /** Live entries: what every sum counts. Removed entries are in `removedEntries`, never here. */
  logEntries: LogEntryState[];
  /** Story T2 (ADR-0029): entries a correction marked removed. Listed (struck through, with Put
   * back) in the item's log and History's list; counted nowhere. */
  removedEntries: LogEntryState[];
  /** Which items were suggested on which day (deduped per item per day). */
  impressions: { itemId: string; date: string }[];
  /** One-shot priority bumps: item sorts first on `forDate`, then expires. */
  bumps: { itemId: string; forDate: string }[];
  /** "Not today" dismissals: item excluded from selection on `date` only. */
  dismissals: { itemId: string; date: string }[];
  /** Story B2 (ADR-0025): each category's parent and label, and old names after renames. Item and
   * log-entry categories in this state are already the current names. */
  categories: Categories;
  /** Story W1 (ADR-0035): your public site's repo, if you've started one. */
  site?: Site;
  /** Story W20 (ADR-0055): all your sites, the first being `site`. */
  sites: SiteEntry[];
  /** Story W19 (ADR-0054): your name, to sign your posts with; none signs them with the site's. */
  postAuthor?: string;
  /** Story W2 (ADR-0042): posts published, oldest first. */
  posts: PublishedPost[];
  /** Story W10 (ADR-0051): posts saved and neither published nor deleted since, oldest save first. */
  savedPosts: SavedPost[];
  /** Photo ids saved posts once had and none has now, so a device can let go of the pictures. */
  droppedPostPhotos: string[];
  /** Story S2 (ADR-0058): where shared items sync, once that's set up. */
  sharing?: Sharing;
  /** Story S2 (ADR-0059): what others did on items you share. Never in `logEntries`, so no sum of
   * yours counts it. */
  sharedCheckins: SharedCheckin[];
  /** Story S2: items shared with you, waiting for a yes or no. */
  sharedOffers: SharedOffer[];
  /** Story S3 (ADR-0060): the categories you share as a whole, by their names now. */
  sharedCategories: SharedCategory[];
  /** Story S3: the categories of others you said yes to, by their id, and where their items go. */
  joinedGroups: Record<string, string>;
  /** Event kinds this reducer version didn't understand (preserved, ignored). */
  unknownEventKinds: string[];
}

export function emptyState(): State {
  return {
    items: {},
    logEntries: [],
    removedEntries: [],
    impressions: [],
    bumps: [],
    dismissals: [],
    categories: emptyCategories(),
    sites: [],
    posts: [],
    savedPosts: [],
    droppedPostPhotos: [],
    sharedCheckins: [],
    sharedOffers: [],
    sharedCategories: [],
    joinedGroups: {},
    unknownEventKinds: [],
  };
}
