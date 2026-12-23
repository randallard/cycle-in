// The board's own parts: how time is said, and the day's bar.
import { describe, expect, it } from "vitest";
import { reduce } from "../core/reduce";
import type { CycleEvent } from "../core/events";
import { dayBarHtml, doneTimeHtml, minutesText, yourTimeHtml } from "./board";

const now = new Date(2026, 11, 23, 12);
const log = (id: string, category: string, minutes: number, day: string): CycleEvent => ({ id, at: `${day}T10:00:00.000Z`, v: 1, kind: "time-logged", entryId: id, category, minutes, effectiveDate: day });
const state = reduce([
  { id: "p", at: "2026-12-01T10:00:00.000Z", v: 1, kind: "category-placed", category: "Cello", parent: "Music" },
  log("a", "Home", 5, "2026-12-23"), log("b", "Cello", 30, "2026-12-23"), log("c", "Home", 100, "2026-12-22"),
]);
const cats = ["Cello", "Home", "Music"];

describe("your time", () => {
  it("says minutes as you would", () => {
    expect([0, 1, 59, 60, 61, 125].map(minutesText)).toEqual(["none yet", "1 min", "59 min", "1 h", "1 h 1 min", "2 h 5 min"]);
  });
  it("counts what's under a category in it, most first, in the bar's words and the list", () => {
    expect(dayBarHtml(state, cats, now)).toContain("Your time today: Music 30 min, Home 5 min. Show it in full.");
    const order = (html: string): string[] => [...html.matchAll(/class="cat">([^<]+)</g)].map((m) => m[1] ?? "");
    expect(order(yourTimeHtml(state, cats, "day", now))).toEqual(["Music", "Cello", "Home"]);
    expect(order(yourTimeHtml(state, cats, "week", now))).toEqual(["Home", "Music", "Cello"]);
  });
  it("says so when nothing is logged", () => {
    expect(dayBarHtml(reduce([]), ["Home"], now)).toContain("Your time today: nothing logged yet.");
  });
  it("offers the time since Start only when there was one, and shows a name as text", () => {
    expect(doneTimeHtml("<b>x", 12, false)).toContain("since Start · 12m");
    expect(doneTimeHtml("<b>x", undefined, false)).not.toContain("since Start");
    expect(doneTimeHtml("<b>x", undefined, true)).not.toContain("<b>x");
  });
});
