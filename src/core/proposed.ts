// Story A1: things someone is offered to add, which they can change and pick from before any of it is
// added. A list handed over (S1) comes this way now; the helper and research will. Pure.
import { MAX_NAME, type HandedItem, type HandedList } from "./handover";

export interface Proposed {
  readonly category: string;
  /** What they're putting them in, once they've said; until then, `category`. */
  readonly into?: string;
  readonly items: readonly HandedItem[];
  /** The ones unticked. */
  readonly off: readonly string[];
  /** The one being changed. */
  readonly changing?: string;
}

export const propose = (list: HandedList): Proposed => ({ category: list.category, items: list.items, off: [] });

/** What will be added, as it's been changed. `have`: ids already here, which stay as they are. */
export const picked = (p: Proposed, have: ReadonlySet<string>): HandedItem[] => p.items.filter((i) => !have.has(i.id) && !p.off.includes(i.id));

export const tick = (p: Proposed, id: string, on: boolean): Proposed => ({ ...p, off: on ? p.off.filter((x) => x !== id) : [...new Set([...p.off, id])] });

export function changing(p: Proposed, id: string | undefined): Proposed {
  const { category, into, items, off } = p;
  return { category, items, off, ...(into !== undefined ? { into } : {}), ...(id !== undefined && items.some((i) => i.id === id) ? { changing: id } : {}) };
}

/** One changed: it keeps its id, and is ticked, since they've just worked on it. Undefined with no name. */
export function change(p: Proposed, next: HandedItem): Proposed | undefined {
  const name = next.name.trim();
  if (name === "" || name.length > MAX_NAME) return undefined;
  const items = p.items.map((i) => (i.id === next.id ? { ...next, name } : i));
  return changing(tick({ ...p, items }, next.id, true), undefined);
}
