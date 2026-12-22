import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { parseDraft, serializeDraft, type SavedDraft } from "./postdraft";

const draft: fc.Arbitrary<SavedDraft> = fc
  .record(
    {
      postId: fc.string(),
      itemId: fc.string(),
      category: fc.string(),
      entryId: fc.string(),
      fields: fc.record({ title: fc.string(), tags: fc.string(), video: fc.string(), notes: fc.string() }),
      photos: fc.array(fc.record({ id: fc.string(), alt: fc.string() })),
      previewed: fc.record({ dir: fc.string(), date: fc.string() }),
      site: fc.constantFrom("https://github.com/me/mine", "https://github.com/us/ours"),
    },
    { requiredKeys: ["fields", "photos"] }
  )
  .filter((d) => d.itemId !== undefined || d.category !== undefined);

describe("the post being written, kept on this device (ADR-0050)", () => {
  it("comes back as it was", async () => {
    await fc.assert(fc.property(draft, (d) => { expect(parseDraft(serializeDraft(d))).toEqual(d); }));
  });
  it("reads anything else as none", async () => {
    await fc.assert(fc.property(fc.oneof(fc.string(), fc.json()), (s) => { expect(parseDraft(s)).toBeUndefined(); }));
    expect(parseDraft(undefined)).toBeUndefined();
    expect(parseDraft(JSON.stringify({ fields: { title: "a", tags: "", video: "", notes: "" }, photos: [] }))).toBeUndefined();
  });
});

describe("the site picked for it (W20)", () => {
  it("comes back only as a site's address", () => {
    const base = { itemId: "i", fields: { title: "", tags: "", video: "", notes: "" }, photos: [] };
    expect(parseDraft(JSON.stringify({ ...base, site: "https://github.com/us/ours" }))?.site).toBe("https://github.com/us/ours");
    expect(parseDraft(JSON.stringify({ ...base, site: "javascript:alert(1)" }))?.site).toBeUndefined();
  });
});
