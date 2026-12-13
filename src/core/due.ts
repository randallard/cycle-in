import { doneThisPeriod, dueDate, leadDays } from "./cadence";
import { daysBetween, dayKey } from "./time";
import type { ItemState } from "./types";

/**
 * Where a dated one-off stands against its due date (story B3, ADR-0027):
 * - `none`: no due date, or it no longer counts (done, or archived);
 * - `later`: due after the window, so an ordinary one-off for now;
 * - `soon`: due today or within its lead time, the item's own (`leadDays`) or else
 *   `defaultLeadDays`; `days` is 0 for today;
 * - `overdue`: the date has passed; `days` is how many days ago (at least 1).
 */
export type DueStatus =
  | { kind: "none" }
  | { kind: "later"; due: string; days: number }
  | { kind: "soon"; due: string; days: number }
  | { kind: "overdue"; due: string; days: number };

export function dueStatus(item: ItemState, now: Date, defaultLeadDays: number): DueStatus {
  const due = dueDate(item.cadence);
  if (due === undefined || item.archived || doneThisPeriod(item, now)) return { kind: "none" };
  const days = daysBetween(dayKey(now), due);
  if (days < 0) return { kind: "overdue", due, days: -days };
  const lead = leadDays(item.cadence) ?? Math.max(0, defaultLeadDays);
  if (days <= lead) return { kind: "soon", due, days };
  return { kind: "later", due, days };
}
