// Story T7 (Ryan's phone run, UAT findings 24 and 25): a History row says its time once, and a move
// says where the item went.
import { describe, expect, it } from "vitest";
import type { CycleEvent } from "../core/events";
import { itemHistory } from "../core/itemlog";
import { reduce } from "../core/reduce";
import { dayKey } from "../core/time";
import { fmtTimeOfDay } from "./format";
import { historyHtml, historyModel } from "./history";

const NOW = new Date(2026, 11, 18, 12, 0);
const at = (day: number, hour: number): string => new Date(2026, 11, day, hour, 0).toISOString();

const added: CycleEvent = {
  id: "e1", at: at(16, 8), v: 1, kind: "item-added",
  item: { id: "a", name: "Fence", category: "repairs", cadence: { kind: "weekly" } },
};
const moved: CycleEvent = { id: "e2", at: at(16, 9), v: 1, kind: "item-recategorized", itemId: "a", category: "farm" };
const logged = (effectiveDate: string): CycleEvent => ({
  id: "e3", at: at(17, 14), v: 1, kind: "time-logged", entryId: "l1", category: "farm", itemId: "a", effectiveDate, minutes: 20,
});

function rowsOf(events: CycleEvent[], kind: "time" | "items", focus = "all", visits = new Map<string, { start: string; eventIds: string[] }[]>()): string[] {
  const state = reduce(events);
  const model = historyModel(state, ["farm", "repairs"], "week", focus, NOW, 1, visits, true, kind, itemHistory(events, state));
  return (historyHtml(model).match(/<tr[\s\S]*?<\/tr>/g) ?? []).slice(1);
}
const times = (s: string, iso: string): number => s.split(fmtTimeOfDay(iso)).length - 1;

describe("a History row's time", () => {
  it("is said once for time logged", () => {
    const [row = ""] = rowsOf([added, logged("2026-12-17")], "time");
    expect(times(row, at(17, 14))).toBe(1);
  });

  it("is left out when the entry counts for an earlier day", () => {
    const [row = ""] = rowsOf([added, logged("2026-12-16")], "time");
    expect(row).toContain("Time logged");
    expect(times(row, at(17, 14))).toBe(0);
  });

  it("is the visit's range when the entry closed one, unless it began another day", () => {
    const log = logged(dayKey(new Date(at(17, 14))));
    const visit = (start: string) => new Map([["a", [{ start, eventIds: ["e3"] }]]]);
    const [row = ""] = rowsOf([added, log], "time", "all", visit(at(17, 13)));
    expect(row).toContain(`${fmtTimeOfDay(at(17, 13))}–${fmtTimeOfDay(at(17, 14))}`);
    const [over = ""] = rowsOf([added, log], "time", "all", visit(at(16, 23)));
    expect(over).not.toContain("–");
  });
});

describe("a moved row", () => {
  it("shows the new category and names the old one, under either category's filter", () => {
    for (const focus of ["all", "cat:farm", "cat:repairs"]) {
      const row = rowsOf([added, moved], "items", focus).find((r) => r.includes("Moved")) ?? "";
      expect(row).toContain("from repairs");
      expect(row).toMatch(/<td class="cat">.*<\/span>farm<\/td>/);
    }
  });
});

describe("an item with its category's name", () => {
  const cello: CycleEvent = {
    id: "c1", at: at(16, 8), v: 1, kind: "item-added",
    item: { id: "c", name: "Cello", category: "cello", cadence: { kind: "daily" } },
  };
  const text = (row: string): string => row.replace(/<[^>]+>/g, " ");
  const said = (row: string, word: RegExp): number => (text(row).match(word) ?? []).length;

  it("says the name once, in an item change and in time logged", () => {
    const log: CycleEvent = { id: "c2", at: at(17, 14), v: 1, kind: "time-logged", entryId: "cl", category: "cello", itemId: "c", minutes: 30 };
    expect(said(rowsOf([cello], "items")[0] ?? "", /cello/gi)).toBe(1);
    expect(said(rowsOf([cello, log], "time")[0] ?? "", /cello/gi)).toBe(1);
  });

  it("still names the category a move went to", () => {
    const to: CycleEvent = { id: "c3", at: at(16, 9), v: 1, kind: "item-recategorized", itemId: "c", category: "Music" };
    const back: CycleEvent = { id: "c4", at: at(16, 10), v: 1, kind: "item-recategorized", itemId: "c", category: "Cello" };
    const row = rowsOf([cello, to, back], "items").find((r) => r.includes("from Music")) ?? "";
    expect(said(row, /cello/gi)).toBe(2);
  });
});
