import type { ItemState } from "./types";
import type { Weekday } from "./time";
import type { Cadence } from "./types";
import { dayKey, fromDayKey, isDayKey, monthKey, timeHasPassed, weekKey } from "./time";

/** A one-off's due date (ADR-0026), or undefined: for any other kind, for no date, and for a
 * value that isn't a real day key (one merged in from elsewhere, say). The only reader of
 * `cadence.due`. */
export function dueDate(cadence: Cadence): string | undefined {
  if (cadence.kind !== "one-off" || cadence.due === undefined) return undefined;
  return isDayKey(cadence.due) ? cadence.due : undefined;
}

/** Has this item been done within the calendar period containing `now`?
 * (ADR-0003: daily = calendar day, weekly = calendar week starting on the
 * configured `weekStartsOn`, monthly = calendar month; one-off = ever.) */
export function doneThisPeriod(
  item: ItemState,
  now: Date,
  weekStartsOn: Weekday = 1
): boolean {
  if (item.lastDoneDay === undefined) return false;
  const last = fromDayKey(item.lastDoneDay);
  switch (item.cadence.kind) {
    case "daily":
      return item.lastDoneDay === dayKey(now);
    case "weekly":
      return weekKey(last, weekStartsOn) === weekKey(now, weekStartsOn);
    case "monthly":
      return monthKey(last) === monthKey(now);
    case "one-off":
      return true; // done once = done forever
  }
}

/**
 * Is `item` due at `now`? Strict calendar periods; an optimal time (`atTime`)
 * delays due-ness to that local time on the due day.
 *
 * - Archived → never. Held → always (that's the point of a hold).
 * - Done this period → not due again until the next period.
 * - Otherwise due — except a timed item before its time today, which is
 *   "upcoming" (eligible for early backfill, not yet due).
 */
export function isDue(
  item: ItemState,
  now: Date,
  weekStartsOn: Weekday = 1
): boolean {
  if (item.archived) return false;
  if (item.held) return true;
  if (doneThisPeriod(item, now, weekStartsOn)) return false;
  const t = item.cadence.atTime;
  if (t !== undefined && !timeHasPassed(now, t)) return false;
  return true;
}

/** Should the UI render this item orange? True when its optimal time has
 * passed today and it hasn't been done yet (per ADR-0003 / the original spec:
 * orange = "you said this time of day, and it already went by"). */
export function isOverdueForTime(
  item: ItemState,
  now: Date,
  weekStartsOn: Weekday = 1
): boolean {
  const t = item.cadence.atTime;
  if (t === undefined || item.archived) return false;
  return timeHasPassed(now, t) && !doneThisPeriod(item, now, weekStartsOn);
}

/** Upcoming = would be due this period but isn't yet (a timed item before its
 * time). Used for the "early" backfill when the due list runs short. */
export function isUpcoming(
  item: ItemState,
  now: Date,
  weekStartsOn: Weekday = 1
): boolean {
  if (item.archived || item.held) return false;
  if (doneThisPeriod(item, now, weekStartsOn)) return false;
  const t = item.cadence.atTime;
  return t !== undefined && !timeHasPassed(now, t);
}

/** The most days ahead an item may ask to come to the top: a year. */
export const MAX_LEAD_DAYS = 365;

/** Whether `n` is a lead time an item may have: a whole number of days, 0 to a year. */
function isLeadDays(n: number): boolean {
  return Number.isInteger(n) && n >= 0 && n <= MAX_LEAD_DAYS;
}

/** The item's own lead time (ADR-0027), or undefined when it has none that counts: no due date,
 * not set, or not a whole number of days from 0 to a year. */
export function leadDays(cadence: Cadence): number | undefined {
  if (dueDate(cadence) === undefined || cadence.leadDays === undefined) return undefined;
  return isLeadDays(cadence.leadDays) ? cadence.leadDays : undefined;
}

/** A cadence from what the add and cadence forms hold (story B3). A due date is only for a one-off,
 * and must be a real day; either mistake refuses the form rather than writing a cadence that would
 * quietly ignore the date. Blank is no due date. */
export type CadenceResult =
  | { ok: true; cadence: Cadence }
  | { ok: false; reason: CadenceRefusal };

export type CadenceRefusal = "due-needs-one-off" | "due-not-a-day" | "lead-needs-due" | "lead-not-days";

/** `leadText` is the item's own "days before" (ADR-0027); blank means the default. */
export function cadenceFrom(
  kind: Cadence["kind"],
  atTime: Cadence["atTime"],
  dueText: string,
  leadText = ""
): CadenceResult {
  const due = dueText.trim();
  const lead = leadText.trim();
  if (due !== "" && !isDayKey(due)) return { ok: false, reason: "due-not-a-day" };
  if (due !== "" && kind !== "one-off") return { ok: false, reason: "due-needs-one-off" };
  if (lead !== "" && due === "") return { ok: false, reason: "lead-needs-due" };
  const leadN = Number(lead);
  if (lead !== "" && (!/^\d+$/.test(lead) || !isLeadDays(leadN))) return { ok: false, reason: "lead-not-days" };
  return {
    ok: true,
    cadence: {
      kind,
      ...(atTime !== undefined ? { atTime } : {}),
      ...(due !== "" ? { due } : {}),
      ...(lead !== "" ? { leadDays: leadN } : {}),
    },
  };
}
