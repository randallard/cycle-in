/** Story T1 (ADR-0028, ADR-0045): how much time a Done logs. A plain Done after a Start logs the time
 * since it; otherwise the configured minutes unless the item already has minutes logged that day; the menu beside Done offers "since Start", a few amounts,
 * no time, or other. Pure: the UI renders these and dispatches the events. */
import type { CycleEvent } from "./events";
import { liveEvents } from "./reduce";
import { dayKey } from "./time";
import type { LogEntryState, State } from "./types";

/** The fixed amounts the menu offers, in minutes. */
export const DONE_AMOUNTS: readonly number[] = [5, 10, 15, 30, 45, 60];

/** The most minutes a Done's "other…" box takes: a day. */
export const MAX_DONE_MINUTES = 1440;

/** One entry in the Done menu. `minutes` is what the Done logs; `none` logs nothing; `other` opens
 * the minutes box. */
export type DoneChoice =
  | { kind: "since-start"; minutes: number }
  | { kind: "amount"; minutes: number }
  | { kind: "none" }
  | { kind: "other" };

/** Minutes already logged against the item on `day`. */
export function minutesLogged(entries: readonly LogEntryState[], itemId: string, day: string): number {
  return entries
    .filter((e) => e.itemId === itemId && e.effectiveDay === day)
    .reduce((sum, e) => sum + (e.minutes ?? 0), 0);
}

/** What a plain Done logs. With an open Start (`sinceStart`, from `sinceStartMinutes`), the time
 * since it (ADR-0045): the Done ends what was started. Otherwise `doneMinutes`, or undefined when the
 * item already has minutes that day, so Start → Log time… → Done doesn't count twice. */
export function plainDoneMinutes(
  entries: readonly LogEntryState[],
  itemId: string,
  day: string,
  doneMinutes: number,
  sinceStart?: number
): number | undefined {
  if (sinceStart !== undefined) return sinceStart;
  if (doneMinutes <= 0) return undefined;
  return minutesLogged(entries, itemId, day) > 0 ? undefined : doneMinutes;
}

/**
 * Minutes since the item's open Start today, or undefined. An open Start is an explicit
 * `item-started` (not one recorded by opening the page) with no `item-done` or log for the item after
 * it. It must be the same day as `now`, and no more than `capMinutes` ago. At least 1.
 */
export function sinceStartMinutes(
  events: readonly CycleEvent[],
  itemId: string,
  now: Date,
  capMinutes: number
): number | undefined {
  let start: string | undefined;
  for (const e of liveEvents(events)) {
    if (e.kind === "item-started" && e.itemId === itemId && e.via === undefined) start = e.at;
    else if ((e.kind === "item-done" || e.kind === "time-logged") && e.itemId === itemId) start = undefined;
  }
  if (start === undefined) return undefined;
  const began = new Date(start);
  if (dayKey(began) !== dayKey(now) || began > now) return undefined;
  const minutes = Math.max(1, Math.floor((now.getTime() - began.getTime()) / 60_000));
  return minutes <= capMinutes ? minutes : undefined;
}

/** The Done menu, in order: since Start when there is one, the amounts, no time, other. */
export function doneChoices(sinceStart: number | undefined): DoneChoice[] {
  return [
    ...(sinceStart !== undefined ? [{ kind: "since-start" as const, minutes: sinceStart }] : []),
    ...DONE_AMOUNTS.map((minutes) => ({ kind: "amount" as const, minutes })),
    { kind: "none" as const },
    { kind: "other" as const },
  ];
}

/** Story T3 (ADR-0030): what Undo writes for a Done: one retraction for each event the Done
 * wrote (its `item-done`, and T1's `via: "done"` log when there was one), and nothing else. */
export function undoDone(writtenIds: readonly string[]): { kind: "event-retracted"; targetEventId: string }[] {
  return writtenIds.map((targetEventId) => ({ kind: "event-retracted", targetEventId }));
}

/** Story T6: the items in `category` done on `day`, with the minutes logged against each that day,
 * by name. The focus page lists them once they've left its list (Ryan's phone run, UAT finding 6). */
export function doneOnDay(
  state: Pick<State, "items" | "logEntries">,
  category: string,
  day: string
): { itemId: string; name: string; minutes: number }[] {
  return Object.values(state.items)
    .filter((it) => it.category === category && !it.archived && it.lastDoneDay === day)
    .map((it) => ({ itemId: it.id, name: it.name, minutes: minutesLogged(state.logEntries, it.id, day) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
