// Story J2 (ADR-0080, ADR-0081): what's private, and the log as demo mode shows it. Demo mode is a filter
// on the events, before anything is derived from them, so no screen needs a rule of its own. Pure.
import { ancestors, currentName } from "./categories";
import type { CycleEvent } from "./events";
import { liveEvents } from "./reduce";
import type { State } from "./types";

export interface Privacy {
  /** Items marked private themselves, by id. */
  readonly items: ReadonlySet<string>;
  /** Categories marked private themselves, by their names now. */
  readonly categories: ReadonlySet<string>;
  /** Marked, or under one that is. Old names of a category count as the category. */
  privateCategory(name: string): boolean;
  /** Marked, or in a private category. */
  privateItem(id: string): boolean;
  /** Left out in demo mode: private, or shared with someone, who hasn't said yes to being shown. */
  hidesCategory(name: string): boolean;
  hidesItem(id: string): boolean;
}

/** `state` is the whole log's, not a filtered one's. */
export function privacyOf(events: readonly CycleEvent[], state: State): Privacy {
  const items = new Set<string>();
  const categories = new Set<string>();
  for (const e of liveEvents(events)) {
    if (e.kind === "item-private") {
      if (e.private) items.add(e.itemId);
      else items.delete(e.itemId);
    } else if (e.kind === "category-private") {
      // By the name now, so a mark follows a rename. Merged into another, it covers that one too.
      const name = currentName(state.categories, e.category);
      if (e.private) categories.add(name);
      else categories.delete(name);
    }
  }
  const shared = new Set(state.sharedCategories.map((g) => g.category));
  const within = (name: string, set: ReadonlySet<string>): boolean => {
    const now = currentName(state.categories, name);
    return set.has(now) || ancestors(state.categories, now).some((a) => set.has(a));
  };
  const privateCategory = (name: string): boolean => within(name, categories);
  const hidesCategory = (name: string): boolean => privateCategory(name) || within(name, shared);
  const inOne = (id: string, test: (name: string) => boolean): boolean => {
    const it = state.items[id];
    return it !== undefined && (test(it.category) || (it.subCategory !== undefined && test(it.subCategory)));
  };
  return {
    items,
    categories,
    privateCategory,
    privateItem: (id) => items.has(id) || inOne(id, privateCategory),
    hidesCategory,
    hidesItem: (id) => items.has(id) || state.items[id]?.shared === true || inOne(id, hidesCategory),
  };
}

/** Every category there is or has been, by its name now: History can still name one that's empty. */
export function categoriesEver(events: readonly CycleEvent[], state: State): string[] {
  const names = new Set<string>(Object.keys(state.categories.byName));
  const add = (name: string | undefined): void => {
    if (name !== undefined) names.add(currentName(state.categories, name));
  };
  for (const i of Object.values(state.categories.byName)) add(i.parent);
  for (const e of liveEvents(events)) {
    if (e.kind === "item-added") add(e.item.category);
    else if (e.kind === "item-recategorized" || e.kind === "time-logged") add(e.category);
    else if (e.kind === "log-corrected") add(e.patch.category);
    else if (e.kind === "post-saved" || e.kind === "post-published") add(e.category);
  }
  return [...names].sort();
}

/** The live log without anything demo mode hides, nor a mention of it. Whatever it doesn't know, it
 * leaves out. */
export function demoEvents(events: readonly CycleEvent[], state: State): CycleEvent[] {
  const p = privacyOf(events, state);
  const live = liveEvents(events);

  // An entry is one thing with its corrections: hidden if any category it ever had is.
  const entries = new Set<string>();
  // A saved post is one thing across its saves, and its photos go with it.
  const posts = new Set<string>();
  const about = (e: { itemId?: string; category?: string }): boolean =>
    (e.itemId !== undefined && p.hidesItem(e.itemId)) || (e.category !== undefined && p.hidesCategory(e.category));
  for (const e of live) {
    if (e.kind === "time-logged") {
      if (about(e) || (e.subCategory !== undefined && p.hidesCategory(e.subCategory))) entries.add(e.entryId);
    } else if (e.kind === "log-corrected") {
      const { category, subCategory } = e.patch;
      if ((category !== undefined && p.hidesCategory(category)) || (subCategory !== undefined && p.hidesCategory(subCategory))) entries.add(e.targetEntryId);
    }
  }
  for (const e of live) {
    if ((e.kind === "post-saved" || e.kind === "post-published") && e.postId !== undefined) {
      if (about(e) || (e.entryId !== undefined && entries.has(e.entryId))) posts.add(e.postId);
    }
  }
  // A tag is typed by hand, so it matches a hidden category's name however it's written.
  const named = new Set(
    [...p.categories, ...Object.keys(state.categories.byName), ...Object.keys(state.categories.alias), ...Object.values(state.items).map((i) => i.category)]
      .filter((n) => p.hidesCategory(n))
      .map((n) => n.toLowerCase())
  );
  const tagsShown = (tags: string[]): string[] => tags.filter((t) => !p.hidesCategory(t) && !named.has(t.trim().toLowerCase()));

  const out: CycleEvent[] = [];
  for (const e of live) {
    switch (e.kind) {
      case "item-added": {
        if (p.hidesItem(e.item.id)) break;
        // It's shown, but it was in a private category once: it starts where it is now instead.
        const { subCategory, ...rest } = e.item;
        const category = p.hidesCategory(rest.category) ? (state.items[e.item.id]?.category ?? rest.category) : rest.category;
        out.push({ ...e, item: { ...rest, category, ...(subCategory !== undefined && !p.hidesCategory(subCategory) ? { subCategory } : {}) } });
        break;
      }
      case "item-recategorized":
        if (!p.hidesItem(e.itemId) && !p.hidesCategory(e.category) && !(e.subCategory !== undefined && p.hidesCategory(e.subCategory))) out.push(e);
        break;
      case "item-renamed":
      case "cadence-changed":
      case "item-howto":
      case "item-archived":
      case "item-unarchived":
      case "item-held":
      case "item-released":
      case "item-started":
      case "item-done":
      case "priority-bumped":
      case "dismissed-today":
      case "impression-shown":
      case "bv-node-advanced":
      case "loop-step-set":
      case "loop-step-cleared":
        if (!p.hidesItem(e.itemId)) out.push(e);
        break;
      case "time-logged":
        if (!entries.has(e.entryId)) out.push(e.tags !== undefined ? { ...e, tags: tagsShown(e.tags) } : e);
        break;
      case "log-corrected":
        if (!entries.has(e.targetEntryId)) out.push(e.patch.tags !== undefined ? { ...e, patch: { ...e.patch, tags: tagsShown(e.patch.tags) } } : e);
        break;
      case "category-placed":
        if (!p.hidesCategory(e.category) && !(e.parent !== undefined && p.hidesCategory(e.parent))) out.push(e);
        break;
      case "category-labeled":
      case "category-researched":
        if (!p.hidesCategory(e.category)) out.push(e);
        break;
      case "category-renamed":
        if (!p.hidesCategory(e.from) && !p.hidesCategory(e.to)) out.push(e);
        break;
      case "post-saved":
      case "post-published":
        if (!about(e) && !(e.postId !== undefined && posts.has(e.postId)) && !(e.entryId !== undefined && entries.has(e.entryId)))
          out.push(e.kind === "post-saved" ? { ...e, tags: tagsShown(e.tags) } : e);
        break;
      case "post-deleted":
        if (!posts.has(e.postId)) out.push(e);
        break;
      case "site-set": // your public site is public already
        out.push(e);
        break;
      case "sharing-set": // who you share with, and through which repo
      case "item-shared":
      case "item-unshared":
      case "category-shared":
      case "category-unshared":
      case "group-joined":
      case "share-declined":
      case "shared-received":
      case "item-private": // the marks themselves say there's something to hide
      case "category-private":
      case "event-retracted": // already applied
        break;
      default:
        break; // a kind from a newer version may name anything
    }
  }
  return out;
}
