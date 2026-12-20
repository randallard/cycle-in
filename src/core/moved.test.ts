import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { moveState, movedAddress, type MoveFacts } from "./moved";

describe("the new address", () => {
  it("is the tag's https: address, and nothing else", () => {
    expect(movedAddress("https://ab-cycle-in.github.io/cycle-in/")).toBe("https://ab-cycle-in.github.io/cycle-in/");
    for (const no of [undefined, null, "", "cycle-in", "http://ab.github.io/", "javascript:alert(1)"]) expect(movedAddress(no)).toBeUndefined();
  });
});

const facts = fc
  .record({
    changes: fc.nat({ max: 50 }),
    behind: fc.nat({ max: 50 }),
    photos: fc.constantFrom("loading" as const, "none" as const, "due" as const, "done" as const),
    unfinishedPost: fc.boolean(),
  })
  .map(({ behind, ...f }): MoveFacts => ({ ...f, notBackedUp: Math.min(behind, f.changes) }));

describe("what's left before clearing", () => {
  it("never offers to clear while anything here isn't in a backup", async () => {
    await fc.assert(
      fc.property(facts, (f) => {
        if (moveState(f).canClear) {
          expect(f.notBackedUp).toBe(0);
          expect(f.unfinishedPost).toBe(false);
          expect(["none", "done"]).toContain(f.photos);
        }
      })
    );
  });

  it("offers it once everything is, unless there's nothing here", () => {
    const done: MoveFacts = { changes: 3, notBackedUp: 0, photos: "done", unfinishedPost: false };
    expect(moveState(done)).toEqual({ empty: false, dataDone: true, canClear: true });
    expect(moveState({ ...done, changes: 0 }).canClear).toBe(true); // only photos here
    expect(moveState({ ...done, changes: 0, photos: "none" })).toEqual({ empty: true, dataDone: true, canClear: false });
    expect(moveState({ ...done, changes: 0, photos: "loading" }).empty).toBe(false);
  });
});
