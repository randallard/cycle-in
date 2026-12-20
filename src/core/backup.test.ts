// Story K1: what counts as a change, when each plan asks, and reading the settings back.
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import type { CycleEvent } from "./events";
import type { BackupPlan, BackupSettings } from "./backup";
import {
  BACKUP_PLANS,
  CHANGES_PLAN,
  askForPlan,
  backedUp,
  backupDue,
  backupFileName,
  backupSubject,
  changeCount,
  changesSince,
  parsePending,
  parseSettings,
} from "./backup";

const at = (iso: string) => new Date(iso);
const ev = (kind: "impression-shown" | "item-done", i: number): CycleEvent =>
  kind === "impression-shown"
    ? { id: `e${String(i)}`, at: "2026-12-13T12:00:00Z", v: 1, kind, itemId: "a", date: "2026-12-13" }
    : { id: `e${String(i)}`, at: "2026-12-13T12:00:00Z", v: 1, kind, itemId: "a" };

describe("changes", () => {
  it("are every event but the board's own record of what it showed", async () => {
    await fc.assert(
      fc.property(fc.array(fc.boolean(), { maxLength: 30 }), (shown) => {
        const events = shown.map((s, i) => ev(s ? "impression-shown" : "item-done", i));
        expect(changeCount(events)).toBe(shown.filter((s) => !s).length);
      })
    );
  });
  it("since the last backup are the count now less the count then, never below zero", () => {
    const s: BackupSettings = { how: "email", plan: "daily", last: { at: "2026-12-13T09:00:00", count: 5 } };
    expect(changesSince(8, s)).toBe(3);
    expect(changesSince(2, s)).toBe(0);
    expect(changesSince(4, undefined)).toBe(4);
  });
});

describe("when each plan asks", () => {
  const plan = fc.constantFrom(...BACKUP_PLANS);
  const when = fc.date({ min: new Date("2026-01-01T00:00:00"), max: new Date("2027-01-01T00:00:00"), noInvalidDate: true });
  it("never when nothing has changed, whatever the plan and the time", async () => {
    await fc.assert(
      fc.property(plan, when, when, fc.integer({ min: 0, max: 50 }), (p, last, now, count) => {
        expect(backupDue({ how: "email", plan: p, last: { at: last.toISOString(), count } }, count, now)).toBe(false);
      })
    );
  });
  it("never straight after a backup, whatever the plan", async () => {
    await fc.assert(
      fc.property(plan, when, fc.integer({ min: 0, max: 50 }), (p, now, count) => {
        const s = backedUp({ how: "folder", plan: p }, count, now);
        expect(backupDue(s, count, now)).toBe(false);
      })
    );
  });
  it("always when something changed and there has never been a backup", async () => {
    await fc.assert(
      fc.property(plan, when, fc.integer({ min: 1, max: 50 }), (p, now, count) => {
        expect(backupDue({ how: "email", plan: p }, count, now)).toBe(true);
      })
    );
  });

  const due = (p: BackupPlan, last: string, now: string, count = 1): boolean =>
    backupDue({ how: "email", plan: p, last: { at: at(last).toISOString(), count: 0 } }, count, at(now));
  it("once a day: from the next day on", () => {
    expect(due("daily", "2026-12-13T08:00:00", "2026-12-13T23:59:00")).toBe(false);
    expect(due("daily", "2026-12-13T23:59:00", "2026-12-14T00:01:00")).toBe(true);
  });
  it("twice a day: once before 5 pm and once after", () => {
    expect(due("twice", "2026-12-13T08:00:00", "2026-12-13T16:59:00")).toBe(false);
    expect(due("twice", "2026-12-13T08:00:00", "2026-12-13T17:00:00")).toBe(true);
    expect(due("twice", "2026-12-13T17:30:00", "2026-12-13T23:00:00")).toBe(false);
    expect(due("twice", "2026-12-13T17:30:00", "2026-12-14T07:00:00")).toBe(true);
  });
  it(`after every ${String(CHANGES_PLAN)} changes, whenever they come`, () => {
    expect(due("changes", "2026-12-13T08:00:00", "2026-12-20T08:00:00", CHANGES_PLAN - 1)).toBe(false);
    expect(due("changes", "2026-12-13T08:00:00", "2026-12-13T08:05:00", CHANGES_PLAN)).toBe(true);
  });
  it("once a week: seven days on", () => {
    expect(due("weekly", "2026-12-13T08:00:00", "2026-12-20T07:59:00")).toBe(false);
    expect(due("weekly", "2026-12-13T08:00:00", "2026-12-20T08:00:00")).toBe(true);
  });
});

describe("asking for a plan", () => {
  const now = at("2026-12-13T10:00:00");
  it("only once there's something to lose, none is chosen, and it wasn't put off today", () => {
    expect(askForPlan(undefined, {}, 0, now)).toBe(false);
    expect(askForPlan(undefined, {}, 1, now)).toBe(true);
    expect(askForPlan(undefined, { notNow: "2026-12-13" }, 1, now)).toBe(false);
    expect(askForPlan(undefined, { notNow: "2026-12-12" }, 1, now)).toBe(true);
    expect(askForPlan({ how: "email", plan: "daily" }, {}, 1, now)).toBe(false);
    // Just restored: not that day, nor later until something changes.
    expect(askForPlan(undefined, { notNow: "2026-12-13", restored: 5 }, 6, now)).toBe(false);
    expect(askForPlan(undefined, { notNow: "2026-12-12", restored: 5 }, 5, now)).toBe(false);
    expect(askForPlan(undefined, { notNow: "2026-12-12", restored: 5 }, 6, now)).toBe(true);
  });
});

describe("names and stored settings", () => {
  it("the subject and file name carry the day, so a filter can match the subject", () => {
    expect(backupSubject(at("2026-12-13T10:00:00"))).toBe("cycle-in backup 2026-12-13");
    expect(backupFileName(at("2026-12-13T10:00:00"))).toBe("cycle-in-backup-2026-12-13.json");
  });
  it("read back what was written, and nothing that isn't settings", async () => {
    await fc.assert(
      fc.property(
        fc.constantFrom("email" as const, "folder" as const),
        fc.constantFrom(...BACKUP_PLANS),
        fc.option(fc.record({ at: fc.constant("2026-12-13T10:00:00.000Z"), count: fc.nat() }), { nil: undefined }),
        (how, plan, last) => {
          const s: BackupSettings = last === undefined ? { how, plan } : { how, plan, last };
          expect(parseSettings(JSON.stringify(s))).toEqual(s);
        }
      )
    );
    for (const bad of [undefined, "", "x", "null", '{"how":"pigeon","plan":"daily"}', '{"how":"email","plan":"hourly"}']) {
      expect(parseSettings(bad)).toBeUndefined();
    }
    expect(parseSettings('{"how":"email","plan":"daily","last":{"at":"x","count":-1}}')).toEqual({ how: "email", plan: "daily" });
    expect(parsePending('{"notNow":"2026-12-13"}')).toEqual({ notNow: "2026-12-13" });
    expect(parsePending("[")).toEqual({});
    expect(parsePending('{"notNow":"2026-12-13","restored":5}')).toEqual({ notNow: "2026-12-13", restored: 5 });
    expect(parsePending('{"restored":-1}')).toEqual({});
  });
});
