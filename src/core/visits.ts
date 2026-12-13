import type { CycleEvent } from "./events";
import { liveEvents } from "./reduce";
import { dayKey } from "./time";

/**
 * A visit to one item: when it was opened or started, and when it ended if the
 * app could see the end (ADR-0022, story C3). Derived from events already in
 * the log, never stored, so it syncs and merges like everything else.
 */
export interface Visit {
  itemId: string;
  /** ISO time of the visit's first event. */
  start: string;
  /** ISO time of the done or log that closed it, the same day. Equal to
   * `start` for a visit that was only a done or a log. Absent while the visit
   * is open: started, with no end seen, so it shows as its start time alone. */
  end?: string;
  /** True when the visit began by opening the item's page, not by pressing
   * Start or by a done/log with no start before it. */
  opened: boolean;
  /** Ids of the events that make up the visit, in (at, id) order. */
  eventIds: string[];
}

/** The item an event engages with, if it's a visit event. */
function engagedItem(e: CycleEvent): string | undefined {
  if (e.kind === "item-started" || e.kind === "item-done" || e.kind === "bv-node-advanced") return e.itemId;
  // A Done's own log (ADR-0028) is part of the Done, not a visit of its own.
  if (e.kind === "time-logged") return e.via === "done" ? undefined : e.itemId;
  return undefined;
}

/** Whether an event closes the visit it belongs to. */
const closes = (e: CycleEvent): boolean => e.kind === "item-done" || e.kind === "time-logged";

/**
 * Every item's visits, oldest first. The rules (ADR-0022):
 * - A start (pressed, or recorded by opening the page) begins a visit, unless
 *   one is already open the same day, in which case it joins that one.
 * - A done or a log closes the open visit when it's the same day, giving the
 *   visit a range. With no open visit that day, it's a visit of its own whose
 *   end is its start.
 * - A step advance joins the open visit the same day, or begins an open visit.
 * - An open visit never runs past its day: a start on a later day begins a new
 *   visit and leaves the old one as its start time alone.
 */
export function deriveVisits(events: readonly CycleEvent[]): Map<string, Visit[]> {
  const out = new Map<string, Visit[]>();
  const open = new Map<string, Visit>();

  for (const e of liveEvents(events)) {
    const itemId = engagedItem(e);
    if (itemId === undefined) continue;
    const list = out.get(itemId) ?? [];
    out.set(itemId, list);

    const current = open.get(itemId);
    const sameDay = current !== undefined && dayKey(new Date(current.start)) === dayKey(new Date(e.at));

    if (current !== undefined && sameDay) {
      current.eventIds.push(e.id);
      if (closes(e)) {
        current.end = e.at;
        open.delete(itemId);
      }
      continue;
    }

    // No open visit today: this event begins one.
    open.delete(itemId);
    const visit: Visit = {
      itemId,
      start: e.at,
      opened: e.kind === "item-started" && e.via === "opened",
      eventIds: [e.id],
    };
    list.push(visit);
    if (closes(e)) visit.end = e.at;
    else open.set(itemId, visit);
  }
  return out;
}

/** Whether an item already has a visit today, open or ended. Opening its page
 * records a visit only when it doesn't, so looking at an item's history after
 * finishing doesn't add one (ADR-0022). Pressing Start always records. */
export function visitedToday(visits: readonly Visit[] | undefined, now: Date): boolean {
  const today = dayKey(now);
  return (visits ?? []).some((v) => dayKey(new Date(v.start)) === today);
}
