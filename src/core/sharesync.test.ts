// Story S2 part 2 (ADR-0058): where shared items sync, and each device's file.
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { deviceFile, parseSharedFile, shareFrom, shareMessage, shareUrl, sharedFileText, sharingFrom, syncTrouble } from "./sharesync";
import type { SharedEvent } from "./shared";

const repo = "https://github.com/our-farm/shared";
describe("where shared items sync (ADR-0058)", () => {
  it("the last well-formed setting wins, and one without a repo ends it", () => {
    const on = { repo, person: "p1", name: " Ryan " };
    expect(sharingFrom([on])).toEqual({ repo: { owner: "our-farm", repo: "shared" }, me: { id: "p1", name: "Ryan" } });
    expect(sharingFrom([on, {}])).toBeUndefined();
    expect(sharingFrom([on, { repo: "nope", person: "p2", name: "X" }, { repo, person: "", name: "X" }])?.me.id).toBe("p1");
  });
  it("a device's file reads back as it was written, whatever is in the notes", async () => {
    const note = fc.string({ unit: "grapheme" }).map((notes): SharedEvent => ({ id: "e", at: "2026-12-01T10:00:00.000Z", itemId: "i", by: { id: "p", name: "R" }, fact: { kind: "log", entryId: "x", day: "2026-12-01", notes } }));
    await fc.assert(fc.property(fc.array(note), (events) => { expect(parseSharedFile(sharedFileText(events))).toEqual(events); }));
  });
  it("anything else reads as nothing, and a file's name can't leave its folder", async () => {
    await fc.assert(fc.property(fc.oneof(fc.string(), fc.json()), (s) => { expect(parseSharedFile(s)).toEqual([]); }));
    await fc.assert(fc.property(fc.string(), (s) => { expect(deviceFile(s)).toMatch(/^[A-Za-z0-9-]*\.json$/); }));
  });
  it("a share link names the repo it was made for, and nothing else reads as one", async () => {
    const name = fc.stringMatching(/^[a-z][a-z0-9]{0,20}$/);
    await fc.assert(fc.property(name, name, (owner, r) => { expect(shareFrom(new URL(shareUrl("https://a.example/cycle-in/#x", { owner, repo: r })).search)).toEqual({ owner, repo: r }); }));
    expect(shareFrom("?share=../../evil")).toBeUndefined();
    expect(shareFrom("?join=a/b")).toBeUndefined();
    expect(shareMessage("https://a.example/", { owner: "our-farm", repo: "shared" })).toContain("https://a.example/?share=our-farm%2Fshared");
  });
  it("says a public repo got nothing", () => {
    expect(syncTrouble("public", { owner: "our-farm", repo: "shared" })).toContain("nothing was sent");
  });
});
