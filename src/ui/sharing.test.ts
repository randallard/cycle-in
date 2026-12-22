// Story S2: who did it and when, in words.
import { describe, expect, it } from "vitest";
import { fmtTimeOfDay } from "./format";
import { lastDoneText, othersHtml, whenDone } from "./sharing";
import type { ItemState } from "../core/types";

const now = new Date(2026, 11, 22, 18, 0);
const at = new Date(2026, 11, 22, 12, 52).toISOString();
const clock = fmtTimeOfDay(at);
const sam = { id: "p", name: "Sam" };
const item: ItemState = { id: "i", name: "Puppy", category: "c", cadence: { kind: "daily" }, held: false, archived: false };

describe("who did it and when (S2)", () => {
  it("says today and the time, another day by its date, and both when it was added later", () => {
    expect(whenDone({ at, day: "2026-12-22" }, now)).toBe(`today at ${clock}`);
    expect(whenDone({ at, day: "2026-12-20" }, now)).toBe(`Dec 20 (added today at ${clock})`);
    expect(whenDone({ at, day: "2026-12-22" }, new Date(2026, 11, 25))).toBe(`Dec 22 at ${clock}`);
  });
  it("last done names them with their time, or you", () => {
    const sharedCheckins = [{ id: "d", itemId: "i", by: sam, at, day: "2026-12-22", done: true }];
    expect(lastDoneText({ ...item, lastDoneDay: "2026-12-22", lastDoneBy: sam }, { sharedCheckins }, now)).toBe(`Last done today at ${clock} by Sam`);
    expect(lastDoneText({ ...item, lastDoneDay: "2026-12-22" }, { sharedCheckins }, now)).toBe("Last done today by you");
    expect(lastDoneText(item, { sharedCheckins }, now)).toBe("");
  });
  it("what someone else typed is shown as text", () => {
    const html = othersHtml([{ id: "d", itemId: "i", by: { id: "p", name: "<b>x" }, at, day: "2026-12-22", done: false, notes: "<img src=x>" }], now);
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;b&gt;x");
  });
});
