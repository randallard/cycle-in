// Add item and How often: what's said is how it will be on the list.
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { Cadence } from "../core/types";
import { oftenText } from "./format";
import { addItemHtml, changeOftenHtml, entryPreview } from "./itemform";

const time = new Date(2026, 0, 1, 8, 15).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
describe("how often, in words", () => {
  it.each<[Cadence, string]>([
    [{ kind: "daily" }, "Every day"],
    [{ kind: "daily", atTime: { hour: 8, minute: 15 } }, `Every day at ${time}`],
    [{ kind: "weekly" }, "Once a week"],
    [{ kind: "weekly", days: [3] }, "Every Wednesday"],
    [{ kind: "weekly", days: [6, 0] }, "Saturday or Sunday"],
    [{ kind: "weekly", days: [1, 3, 5], everyDay: true }, "Every Monday, Wednesday and Friday"],
    [{ kind: "monthly" }, "Once a month"],
    [{ kind: "one-off" }, "Once"],
    [{ kind: "one-off", due: "2026-12-30", leadDays: 1 }, "Once, by Dec 30, on top 1 day before"],
  ])("%j is %s", (c, says) => { expect(oftenText(c)).toBe(says); });
});
describe("the form", () => {
  it("offers the category you're in first, at most eight, and always another", () => {
    const html = addItemHtml(Array.from({ length: 20 }, (_, i) => `Cat ${String(i)}`), "Cat 15");
    expect([...html.matchAll(/name="cat"/g)]).toHaveLength(9);
    expect(html.indexOf('value="Cat 15" checked')).toBeGreaterThan(0);
    expect(html).toContain("Something else");
  });
  it("shows nothing typed as markup", async () => {
    await fc.assert(fc.property(fc.string(), fc.string(), (name, cat) => {
      expect(entryPreview(`<img ${name}`, `<b ${cat}`, { kind: "daily" }, [])).not.toMatch(/<img |<b [^>]/);
    }));
  });
  it("holds what an item has", () => {
    const html = changeOftenHtml("i", { kind: "weekly", days: [6], atTime: { hour: 7, minute: 5 } });
    expect(html).toContain('name="day" value="6" checked');
    expect(html).toContain('value="07:05"');
    expect(html).toContain('name="kind" value="weekly" checked');
  });
});
