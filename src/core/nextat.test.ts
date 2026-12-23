// Events made in one go keep the order they were made in.
import * as fc from "fast-check";
import { expect, it } from "vitest";
import { nextAt } from "./time";

it("events made within a second of each other are in the order they were made, however the clock stutters", async () => {
  await fc.assert(
    fc.property(fc.array(fc.integer({ min: -5, max: 5 }), { minLength: 1, maxLength: 60 }), (steps) => {
      let now = Date.UTC(2026, 11, 22);
      let last: string | undefined;
      for (const s of steps) {
        now += s;
        const at = nextAt(new Date(now), last);
        if (last !== undefined) expect(at > last).toBe(true);
        last = at;
      }
    })
  );
});
it("a clock put back is believed, and otherwise it's now", () => {
  const d = new Date("2026-12-22T10:00:00.000Z");
  expect(nextAt(d, undefined)).toBe(d.toISOString());
  expect(nextAt(d, "2026-12-22T09:00:00.000Z")).toBe(d.toISOString());
  expect(nextAt(d, "2026-12-23T10:00:00.000Z")).toBe(d.toISOString());
});
