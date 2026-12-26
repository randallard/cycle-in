// Story S1 (ADR-0061): a category's items handed over as a copy, inside a link. Pure.
import { cleanHowto } from "./howto";
import { MAX_CATEGORY } from "./quickstart";
import { parseCadence } from "./shared";
import type { Cadence, ItemState } from "./types";

export interface HandedItem {
  /** Kept, so the same items are recognised if they're shared through a repo later. */
  id: string;
  name: string;
  cadence: Cadence;
  /** Story S4 (ADR-0063). */
  howto?: string;
}

export interface HandedList {
  category: string;
  items: HandedItem[];
}

const START = "#list=";
/** The longest item name Add item takes, and the most items a link is read for. */
export const MAX_NAME = 120;
const MAX_ITEMS = 200;
/** Longer than this, some apps cut a link short, and the list with it. */
export const MAX_LINK = 6_000;

/** What would be handed over: the category's items that aren't put away or, if one-off, already done. Only
 * each one's name and how often. */
export function listOf(category: string, items: readonly ItemState[]): HandedList {
  return {
    category,
    items: items
      .filter((i) => i.category === category && !i.archived && !(i.cadence.kind === "one-off" && i.lastDoneDay !== undefined))
      .map(({ id, name, cadence, howto }) => ({ id, name, cadence, ...(howto !== undefined ? { howto } : {}) })),
  };
}

/** cycle-in's address with the list after the `#`, which browsers don't send to the site. */
export function handoverUrl(appBase: string, list: HandedList): string {
  const text = JSON.stringify([1, list.category, list.items.map((i) => [i.id, i.name, i.cadence, ...(i.howto !== undefined ? [i.howto] : [])])]);
  const b64 = btoa(Array.from(new TextEncoder().encode(text), (b) => String.fromCharCode(b)).join(""));
  const u = new URL(appBase);
  u.search = "";
  u.hash = `${START}${b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
  return u.href;
}

export const isHandover = (hash: string): boolean => hash.startsWith(START);

/** The list a link holds, or undefined when it isn't whole. Anyone can write one, so it's all checked. */
export function listFrom(hash: string): HandedList | undefined {
  if (!isHandover(hash)) return undefined;
  let v: unknown;
  try {
    const raw = atob(hash.slice(START.length).replace(/-/g, "+").replace(/_/g, "/"));
    v = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(raw, (c) => c.charCodeAt(0))));
  } catch {
    return undefined;
  }
  if (!Array.isArray(v)) return undefined;
  const top: unknown[] = v;
  const [version, category, list] = top;
  if (version !== 1 || typeof category !== "string" || category.trim() === "" || category.length > MAX_CATEGORY) return undefined;
  if (!Array.isArray(list) || list.length > MAX_ITEMS) return undefined;
  const items = new Map<string, HandedItem>();
  for (const one of list) {
    if (!Array.isArray(one)) return undefined;
    const parts: unknown[] = one;
    const [id, name, how, words] = parts;
    const howto = words === undefined ? "" : cleanHowto(words);
    if (howto === undefined) return undefined;
    const cadence = parseCadence(how);
    if (typeof id !== "string" || id === "" || typeof name !== "string" || name.trim() === "" || name.length > MAX_NAME || cadence === undefined) return undefined;
    if (!items.has(id)) items.set(id, { id, name, cadence, ...(howto !== "" ? { howto } : {}) });
  }
  return items.size > 0 ? { category, items: [...items.values()] } : undefined;
}

/** The message that hands a list over. */
export function handoverMessage(appBase: string, list: HandedList): string {
  return [
    `Here's a list for you: ${list.category}, ${list.items.length === 1 ? "1 thing" : `${String(list.items.length)} things`} to do.`,
    "",
    "Open this link on your phone. It shows the list in cycle-in, a free web page that keeps up with what's due, and asks before adding it. There's nothing to sign up for, and it's yours to change from there:",
    "",
    handoverUrl(appBase, list),
  ].join("\n");
}
