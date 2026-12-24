// Story T4 (ADR-0033, ADR-0034): what happened to items, for History's master log.
import type { CycleEvent } from "./events";
import { liveEvents } from "./reduce";
import { dayKey } from "./time";
import type { Cadence, State } from "./types";

/** One change to an item, in the terms a row shows. */
export type ItemChange =
  | { kind: "added" }
  | { kind: "renamed"; from: string }
  | { kind: "moved"; from: string }
  | { kind: "cadence"; from: Cadence; to: Cadence }
  /** A Done, with its own `via: "done"` log folded in (ADR-0033): that entry's current minutes and
   * trail, or no minutes once the entry is removed or when the Done logged none. */
  | { kind: "done"; entryId?: string; logEventId?: string; minutes?: number; wasMinutes?: number }
  | { kind: "archived" }
  | { kind: "unarchived" }
  | { kind: "held" }
  | { kind: "released" };

export interface ItemRow {
  eventId: string;
  itemId: string;
  /** The item's name now (it may have been renamed since). */
  name: string;
  /** The item's category once it happened: for a move, the one it moved to. */
  category: string;
  at: string;
  /** The day it counts for: a Done's effective date, otherwise the local day of `at`. */
  day: string;
  change: ItemChange;
}

/** Story T5 (ADR-0047): what removing a Done from History retracts: exactly the events it wrote, its
 * `item-done` and its own `via: "done"` log when it had one, as an Undo would (ADR-0030). */
export function doneEventIds(row: Pick<ItemRow, "eventId" | "change">): string[] {
  if (row.change.kind !== "done") return [];
  return row.change.logEventId !== undefined ? [row.eventId, row.change.logEventId] : [row.eventId];
}

/** Every listed change to every item, oldest first, from the live log only: a retracted event (an
 * undone Done, T3) leaves no row. Each event is its own row, with no collapsing (ADR-0034); the one
 * merge is a Done with its own log. */
export function itemHistory(events: readonly CycleEvent[], state: State): ItemRow[] {
  const rows: ItemRow[] = [];
  const name = new Map<string, string>();
  const category = new Map<string, string>();
  const cadence = new Map<string, Cadence>();
  /** The latest Done row per item still waiting for its own log. */
  const openDone = new Map<string, ItemRow>();
  const live = new Map(state.logEntries.map((l) => [l.id, l]));

  const push = (e: CycleEvent, itemId: string, change: ItemChange, day = dayKey(new Date(e.at))): ItemRow => {
    const row: ItemRow = {
      eventId: e.id,
      itemId,
      name: state.items[itemId]?.name ?? name.get(itemId) ?? itemId,
      category: category.get(itemId) ?? state.items[itemId]?.category ?? "",
      at: e.at,
      day,
      change,
    };
    rows.push(row);
    return row;
  };

  for (const e of liveEvents(events)) {
    switch (e.kind) {
      case "item-added":
        name.set(e.item.id, e.item.name);
        category.set(e.item.id, e.item.category);
        cadence.set(e.item.id, e.item.cadence);
        push(e, e.item.id, { kind: "added" });
        break;
      case "item-renamed": {
        const from = name.get(e.itemId);
        name.set(e.itemId, e.name);
        if (from !== undefined && from !== e.name) push(e, e.itemId, { kind: "renamed", from });
        break;
      }
      case "item-recategorized": {
        const from = category.get(e.itemId);
        category.set(e.itemId, e.category);
        if (from !== undefined && from !== e.category) push(e, e.itemId, { kind: "moved", from });
        break;
      }
      case "cadence-changed": {
        const from = cadence.get(e.itemId);
        cadence.set(e.itemId, e.cadence);
        if (from !== undefined) push(e, e.itemId, { kind: "cadence", from, to: e.cadence });
        break;
      }
      case "item-done":
        openDone.set(e.itemId, push(e, e.itemId, { kind: "done" }, e.effectiveDate ?? dayKey(new Date(e.at))));
        break;
      case "time-logged": {
        if (e.via !== "done" || e.itemId === undefined) break;
        const done = openDone.get(e.itemId);
        if (done === undefined) break;
        openDone.delete(e.itemId);
        const entry = live.get(e.entryId);
        done.change = {
          kind: "done",
          entryId: e.entryId,
          logEventId: e.id,
          ...(entry?.minutes !== undefined ? { minutes: entry.minutes } : {}),
          ...(entry?.was?.minutes !== undefined ? { wasMinutes: entry.was.minutes } : {}),
        };
        break;
      }
      case "item-archived":
        push(e, e.itemId, { kind: "archived" });
        break;
      case "item-unarchived":
        push(e, e.itemId, { kind: "unarchived" });
        break;
      case "item-held":
        push(e, e.itemId, { kind: "held" });
        break;
      case "item-released":
        push(e, e.itemId, { kind: "released" });
        break;
      // Not listed (ADR-0033): visits, momentary or automatic events, step and loop moves.
      case "item-started":
      case "impression-shown":
      case "dismissed-today":
      case "priority-bumped":
      case "bv-node-advanced":
      case "loop-step-set":
      case "loop-step-cleared":
      case "log-corrected":
      case "event-retracted":
      case "category-placed": // B2 (ADR-0025): these three say things about a category, not an item
      case "category-labeled":
      case "category-renamed":
      case "category-researched":
      case "site-set": // W1: about the person's site, not an item
      case "post-saved": // W10 (ADR-0051): listed on its item's or category's page, as saved posts
      case "post-deleted":
      case "item-howto": // S4: on the item's page as it is now, not as a change
      case "sharing-set":
      case "item-shared": // S2: its screens, and who did what, come with part 3
      case "item-unshared":
      case "category-shared":
      case "category-unshared":
      case "group-joined":
      case "share-declined":
      case "shared-received":
      case "item-private": // J2: said on the Private page
      case "category-private":
      case "post-published": // W2: shown on the item's page as its posts, not as a change
        break;
      default:
        break; // a kind from a newer version: preserved in the log, not listed
    }
  }
  return rows;
}

/** The `via: "done"` log entries folded into a Done row: History's Everything view lists them as
 * part of their Done, not again as time rows. */
export function foldedEntryIds(rows: readonly ItemRow[]): Set<string> {
  const ids = new Set<string>();
  for (const r of rows) if (r.change.kind === "done" && r.change.entryId !== undefined) ids.add(r.change.entryId);
  return ids;
}
