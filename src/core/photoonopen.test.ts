// Ryan, 2026-12-18: "an option to change bg only once a day".
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { photoOnOpen } from "./backdrop";

const ids = fc.uniqueArray(fc.constantFrom("a", "b", "c", "d"));
const rnd = fc.double({ min: 0, max: 1, maxExcluded: true, noNaN: true });
const id = fc.constantFrom("a", "b", "c", "d");

describe("photoOnOpen", () => {
  it("property: once a day keeps today's photo, as long as it's still here", async () => {
    await fc.assert(
      fc.property(ids, id, rnd, (all, was, r) => {
        const got = photoOnOpen(all, { id: was, day: "2026-12-18" }, "2026-12-18", "day", r);
        if (all.includes(was)) expect(got).toBe(was);
        else expect(got === undefined).toBe(all.length === 0);
      })
    );
  });

  it("property: a new day, or each open, brings another whenever there is one", async () => {
    await fc.assert(
      fc.property(ids, id, rnd, fc.constantFrom(["2026-12-17", "day"] as const, ["2026-12-18", "open"] as const), (all, was, r, [day, when]) => {
        const got = photoOnOpen(all, { id: was, day }, "2026-12-18", when, r);
        if (all.some((x) => x !== was)) expect(got).not.toBe(was);
        expect(got === undefined).toBe(all.length === 0);
      })
    );
  });
});
