// Story B2 (ADR-0025): efforts are category names with a parent and a label. A category stays a
// name on each item and log entry; these events say things *about* names, and the table below is
// derived from them. Pure, so it's property-tested in categories.test.ts.
import type { CycleEvent } from "./events";
import { MAX_CATEGORY } from "./quickstart";

export type CategoryLabel = "skill" | "effort";

export interface CategoryInfo {
  /** The category this one sits under, by its current name. Absent: top level. */
  parent?: string;
  /** Absent: a plain category, as every category was before B2. */
  label?: CategoryLabel;
  /** ADR-0068: the address of its research, always http(s). */
  research?: string;
}

export interface Categories {
  /** Arrangement and label, keyed by current name. Only names something was said about. */
  byName: Record<string, CategoryInfo>;
  /** Every old name, mapped straight to its current name (`category-renamed`). */
  alias: Record<string, string>;
}

export type CategoryEvent = Extract<
  CycleEvent,
  { kind: "category-placed" | "category-labeled" | "category-renamed" | "category-researched" }
>;

export function emptyCategories(): Categories {
  return { byName: {}, alias: {} };
}

/** Story O14 (ADR-0048): where an item goes when no category was chosen. A name like any other:
 * nothing treats it specially. */
export const GENERAL = "General";

/** A typed category, as the one already in use when they differ only by case ("cello", "Cello"). */
export function matchCategory(typed: string, inUse: readonly string[]): string {
  const t = typed.trim();
  return inUse.includes(t) ? t : (inUse.find((c) => c.toLowerCase() === t.toLowerCase()) ?? t);
}

/** A usable category name: trimmed, non-empty, at most MAX_CATEGORY characters. Payloads are only
 * envelope-checked on import, so anything else is skipped, never trusted. */
export function categoryName(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  const t = v.trim();
  return t !== "" && t.length <= MAX_CATEGORY ? t : undefined;
}

/** The most an address can be, so a pasted page doesn't end up in the log. */
export const MAX_RESEARCH_URL = 300;

/** A web address, tidied by the browser's own reading of it; anything else is no address. It ends up
 * in a link, so a payload is checked here every time, not only when it's typed. */
export function researchUrl(v: unknown): string | undefined {
  if (typeof v !== "string" || v.length > MAX_RESEARCH_URL) return undefined;
  const t = v.trim();
  const u = URL.parse(/^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}`);
  if (u === null || (u.protocol !== "https:" && u.protocol !== "http:") || !u.hostname.includes(".") || u.username !== "" || u.password !== "") return undefined;
  return u.href;
}

/** The current name for `name`, following renames. */
export function currentName(c: Categories, name: string): string {
  return c.alias[name] ?? name;
}

/** Build the table from the category events, already in `(at, id)` order (the reducer's order). */
export function buildCategories(events: readonly CategoryEvent[]): Categories {
  const next = new Map<string, string>(); // one hop: old name -> the name it was renamed to
  const info = new Map<string, CategoryInfo>();

  const resolve = (n: string): string => {
    const seen = new Set<string>();
    let cur = n;
    for (let to = next.get(cur); to !== undefined && !seen.has(cur); to = next.get(cur)) {
      seen.add(cur);
      cur = to;
    }
    return cur;
  };
  const infoOf = (n: string): CategoryInfo => {
    let i = info.get(n);
    if (!i) {
      i = {};
      info.set(n, i);
    }
    return i;
  };
  const parentOf = (n: string): string | undefined => {
    const p = info.get(n)?.parent;
    return p === undefined ? undefined : resolve(p);
  };

  for (const e of events) {
    switch (e.kind) {
      case "category-placed": {
        const c = categoryName(e.category);
        if (c === undefined) break;
        const cat = resolve(c);
        const rawParent: unknown = e.parent;
        if (rawParent === undefined) {
          delete infoOf(cat).parent;
          break;
        }
        const p = categoryName(rawParent);
        if (p === undefined) break;
        const parent = resolve(p);
        // No category under itself, and no loop: walk up from the new parent.
        let loops = parent === cat;
        const seen = new Set<string>();
        for (let up = parentOf(parent); up !== undefined && !loops && !seen.has(up); up = parentOf(up)) {
          seen.add(up);
          if (up === cat) loops = true;
        }
        if (!loops) infoOf(cat).parent = parent;
        break;
      }
      case "category-labeled": {
        const c = categoryName(e.category);
        if (c === undefined) break;
        const cat = resolve(c);
        const label: unknown = e.label;
        if (label === undefined) delete infoOf(cat).label;
        else if (label === "skill" || label === "effort") infoOf(cat).label = label;
        break;
      }
      case "category-researched": {
        const c = categoryName(e.category);
        if (c === undefined) break;
        const raw: unknown = e.url;
        const url = researchUrl(raw);
        if (raw === undefined) delete infoOf(resolve(c)).research;
        else if (url !== undefined) infoOf(resolve(c)).research = url;
        break;
      }
      case "category-renamed": {
        const from = categoryName(e.from);
        const to = categoryName(e.to);
        if (from === undefined || to === undefined) break;
        const f = resolve(from);
        if (f === to) break;
        let target: string;
        if (resolve(to) === f) {
          // Renaming back to an old name of this category: that name is current again.
          next.delete(to);
          target = to;
        } else {
          // A new name, or another category's name (a merge into it).
          target = resolve(to);
        }
        next.set(f, target);
        const moved = info.get(f);
        if (moved) {
          info.delete(f);
          const t = infoOf(target);
          // The target keeps what it already had; it takes the rest from the renamed one.
          if (t.parent === undefined && moved.parent !== undefined) t.parent = moved.parent;
          if (t.label === undefined && moved.label !== undefined) t.label = moved.label;
          if (t.research === undefined && moved.research !== undefined) t.research = moved.research;
        }
        break;
      }
    }
  }

  // Resolve parents through the final renames, then drop anything a rename made circular
  // (a merge can put a category under itself or close a loop). Sorted, so the result is fixed.
  const byName: Record<string, CategoryInfo> = {};
  for (const [n, i] of [...info.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    const out: CategoryInfo = {};
    if (i.parent !== undefined) out.parent = resolve(i.parent);
    if (i.label !== undefined) out.label = i.label;
    if (i.research !== undefined) out.research = i.research;
    if (out.parent !== undefined || out.label !== undefined || out.research !== undefined) byName[n] = out;
  }
  for (const n of Object.keys(byName).sort()) {
    const seen = new Set<string>([n]);
    for (let cur = n, up = byName[n]?.parent; up !== undefined; cur = up, up = byName[up]?.parent) {
      if (seen.has(up)) {
        const i = byName[cur];
        if (i) delete i.parent;
        break;
      }
      seen.add(up);
    }
  }
  const kept: Record<string, CategoryInfo> = {};
  for (const [n, i] of Object.entries(byName)) {
    if (i.parent !== undefined || i.label !== undefined || i.research !== undefined) kept[n] = i;
  }

  const alias: Record<string, string> = {};
  for (const old of next.keys()) {
    const cur = resolve(old);
    if (cur !== old) alias[old] = cur;
  }
  return { byName: kept, alias };
}

/** The chain of parents above `name`, nearest first. */
export function ancestors(c: Categories, name: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>([name]);
  for (let up = c.byName[name]?.parent; up !== undefined && !seen.has(up); up = c.byName[up]?.parent) {
    seen.add(up);
    out.push(up);
  }
  return out;
}

/** Top-level categories in order, each with everything under it in tree order (Today's balance:
 * one share per top-level category, UAT finding 29). `depth` is 1 for a child, 2 for its child. */
export function byTopLevel(c: Categories, names: readonly string[]): { top: string; under: { category: string; depth: number }[] }[] {
  const below = (name: string, depth: number): { category: string; depth: number }[] =>
    childrenOf(c, name).flatMap((k) => [{ category: k, depth }, ...below(k, depth + 1)]);
  return names.filter((n) => c.byName[n]?.parent === undefined).map((top) => ({ top, under: below(top, 1) }));
}

/** `name` and everything under it: what its balance adds up, and its focus page's history lists. */
export function withUnder(c: Categories, name: string): Set<string> {
  const all = new Set([name]);
  for (const n of all) for (const k of childrenOf(c, n)) all.add(k);
  return all;
}

/** The categories directly under `name`. */
export function childrenOf(c: Categories, name: string): string[] {
  return Object.keys(c.byName)
    .filter((n) => c.byName[n]?.parent === name)
    .sort();
}
