/** Story K1: a backup plan for the data, chosen after the first progress. Pure: what counts as a
 * change, when a backup is due, and reading this device's backup settings back. Sending the file
 * (share sheet, or a download and an email draft) is the shell's. */
import type { CycleEvent } from "./events";
import { dayKey } from "./time";

/** How the backup goes: to yourself by email (recommended), or into a folder you sync. */
export type BackupHow = "email" | "folder";
export const BACKUP_HOWS: readonly BackupHow[] = ["email", "folder"];

/** When cycle-in asks. Every plan asks only when something has changed since the last backup. */
export type BackupPlan = "daily" | "twice" | "changes" | "weekly";
export const BACKUP_PLANS: readonly BackupPlan[] = ["daily", "twice", "changes", "weekly"];

/** The "every so many changes" plan's number. */
export const CHANGES_PLAN = 10;
/** "Twice a day": the second backup is asked for from this hour on. */
export const EVENING_HOUR = 17;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** This device's backup settings: managed facts, kept in localStorage, never in the log. */
export interface BackupSettings {
  readonly how: BackupHow;
  readonly plan: BackupPlan;
  /** When the last backup was made, and how many changes the log held then. */
  readonly last?: { readonly at: string; readonly count: number };
}

/** Before a plan is chosen: "Not now" puts the question off until another day. So does bringing a
 * backup into an empty cycle-in, which has one already until something changes (`restored`, the count
 * of changes it came with). */
export interface BackupPending {
  readonly notNow?: string;
  readonly restored?: number;
}

/** Events a person made, or that came from another device: all of them but the board's own record
 * of what it showed, which it writes by itself on every look, and what someone you share with did,
 * which is in the private repo too (S2). */
export function isChange(e: CycleEvent): boolean {
  return e.kind !== "impression-shown" && e.kind !== "shared-received";
}

export function changeCount(events: readonly CycleEvent[]): number {
  let n = 0;
  for (const e of events) if (isChange(e)) n++;
  return n;
}

/** Changes since the last backup. The log only grows, so this is the count now less the count
 * then; never below zero. */
export function changesSince(count: number, s: BackupSettings | undefined): number {
  return Math.max(0, count - (s?.last?.count ?? 0));
}

/** "Twice a day"'s half of a day: before EVENING_HOUR, or from it on. */
function halfDay(d: Date): string {
  return `${dayKey(d)}${d.getHours() >= EVENING_HOUR ? "pm" : "am"}`;
}

/** Whether the plan asks for a backup now. Never when nothing has changed. */
export function backupDue(s: BackupSettings, count: number, now: Date): boolean {
  const changes = changesSince(count, s);
  if (changes === 0) return false;
  const last = s.last === undefined ? undefined : new Date(s.last.at);
  if (last === undefined || Number.isNaN(last.getTime())) return true;
  switch (s.plan) {
    case "daily":
      return dayKey(last) !== dayKey(now);
    case "twice":
      return halfDay(last) !== halfDay(now);
    case "changes":
      return changes >= CHANGES_PLAN;
    case "weekly":
      return now.getTime() - last.getTime() >= WEEK_MS;
  }
}

/** Whether to ask for a plan now: there's something to lose, none is chosen, and it wasn't put
 * off today. */
export function askForPlan(s: BackupSettings | undefined, p: BackupPending, count: number, now: Date): boolean {
  return s === undefined && count > (p.restored ?? 0) && p.notNow !== dayKey(now);
}

/** The settings after a backup made now. */
export function backedUp(s: BackupSettings, count: number, now: Date): BackupSettings {
  return { how: s.how, plan: s.plan, last: { at: now.toISOString(), count } };
}

/** Every backup email has this subject and the day, so an email filter can match it (K2). */
export const BACKUP_SUBJECT = "cycle-in backup";

export function backupSubject(now: Date): string {
  return `${BACKUP_SUBJECT} ${dayKey(now)}`;
}

export function backupFileName(now: Date): string {
  return `cycle-in-backup-${dayKey(now)}.json`;
}

/** The settings stored text names, or undefined for anything else. */
export function parseSettings(text: string | undefined): BackupSettings | undefined {
  if (text === undefined) return undefined;
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (typeof v !== "object" || v === null) return undefined;
  const how = BACKUP_HOWS.find((x) => x === Reflect.get(v, "how"));
  const plan = BACKUP_PLANS.find((x) => x === Reflect.get(v, "plan"));
  if (how === undefined || plan === undefined) return undefined;
  const l: unknown = Reflect.get(v, "last");
  if (typeof l === "object" && l !== null) {
    const at: unknown = Reflect.get(l, "at");
    const count: unknown = Reflect.get(l, "count");
    if (typeof at === "string" && typeof count === "number" && Number.isInteger(count) && count >= 0) {
      return { how, plan, last: { at, count } };
    }
  }
  return { how, plan };
}

export function parsePending(text: string | undefined): BackupPending {
  if (text === undefined) return {};
  try {
    const v: unknown = JSON.parse(text);
    if (typeof v !== "object" || v === null) return {};
    const n: unknown = Reflect.get(v, "notNow");
    const r: unknown = Reflect.get(v, "restored");
    return { ...(typeof n === "string" ? { notNow: n } : {}), ...(typeof r === "number" && Number.isInteger(r) && r >= 0 ? { restored: r } : {}) };
  } catch {
    return {};
  }
}
