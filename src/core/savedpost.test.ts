// Story W10 (ADR-0051): saved posts, folded from the log.
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { CycleEvent } from "./events";
import { reduce } from "./reduce";
import { samePost } from "./savedpost";

const at = (n: number): string => `2026-12-19T10:00:${String(n).padStart(2, "0")}.000Z`;
const save = (n: number, postId: string, title: string, photos: string[] = []): CycleEvent => ({
  id: `e${String(n)}`, at: at(n), v: 1, kind: "post-saved", postId, itemId: "i1", title, tags: ["a"], notes: "n", photos: photos.map((id) => ({ id, alt: "" })),
});
const gone = (n: number, postId: string): CycleEvent => ({ id: `e${String(n)}`, at: at(n), v: 1, kind: "post-deleted", postId });
const published = (n: number, postId?: string): CycleEvent => ({
  id: `e${String(n)}`, at: at(n), v: 1, kind: "post-published", itemId: "i1", dir: "2026-12-19-x", title: "x", item: "x", ...(postId !== undefined ? { postId } : {}),
});

describe("saved posts", () => {
  it("keeps the site picked for it, and a different site is a change worth saving (W20)", () => {
    const saveTo = (site: string): CycleEvent => ({ id: "e1", at: at(1), v: 1, kind: "post-saved", postId: "p", itemId: "i1", title: "a", tags: ["a"], notes: "n", photos: [], site });
    const ours = saveTo("https://github.com/us/ours");
    expect(reduce([ours]).savedPosts[0]?.site).toBe("https://github.com/us/ours");
    expect(reduce([saveTo("not a site")]).savedPosts[0]?.site).toBeUndefined();
    const [a, b] = [reduce([save(1, "p", "a")]).savedPosts[0], reduce([ours]).savedPosts[0]];
    expect(a !== undefined && b !== undefined && samePost(a, b)).toBe(false);
  });

  it("the latest save is the post, and saving again doesn't make another", () => {
    const s = reduce([save(1, "p", "first"), save(2, "q", "other"), save(3, "p", "second")]);
    expect(s.savedPosts.map((p) => [p.id, p.title, p.at])).toEqual([["q", "other", at(2)], ["p", "second", at(3)]]);
  });

  it("publishing or deleting one ends it, even if another device saved it later", () => {
    expect(reduce([save(1, "p", "a"), published(2, "p")]).savedPosts).toEqual([]);
    expect(reduce([save(1, "p", "a"), published(2, "p")]).posts).toHaveLength(1);
    expect(reduce([save(1, "p", "a"), gone(2, "p"), save(3, "p", "late")]).savedPosts).toEqual([]);
    expect(reduce([save(1, "p", "a"), published(2)]).savedPosts).toHaveLength(1);
  });

  it("says which photos no saved post has any more", () => {
    const s = reduce([save(1, "p", "a", ["x", "y"]), save(2, "p", "a", ["y"]), save(3, "q", "b", ["z"]), gone(4, "q")]);
    expect(s.droppedPostPhotos).toEqual(["x", "z"]);
  });

  it("every photo ever saved is either in a saved post or dropped, never both, whatever the order of events", async () => {
    const step = fc.tuple(fc.constantFrom("save", "delete", "publish"), fc.constantFrom("p", "q"), fc.uniqueArray(fc.constantFrom("x", "y", "z"), { maxLength: 3 }));
    await fc.assert(
      fc.property(fc.array(step, { maxLength: 12 }), (steps) => {
        const events = steps.map(([k, id, ph], n) => (k === "save" ? save(n, id, "t", ph) : k === "delete" ? gone(n, id) : published(n, id)));
        const s = reduce(events);
        expect(reduce([...events].reverse())).toEqual(s);
        const kept = new Set(s.savedPosts.flatMap((p) => p.photos.map((x) => x.id)));
        const ever = new Set(steps.flatMap(([k, , ph]) => (k === "save" ? ph : [])));
        expect(new Set([...kept, ...s.droppedPostPhotos])).toEqual(ever);
        expect(s.droppedPostPhotos.some((id) => kept.has(id))).toBe(false);
      })
    );
  });

  it("a malformed one from a bundle is left out, never a crash", async () => {
    const junk = fc.record({ postId: fc.jsonValue(), itemId: fc.jsonValue(), title: fc.jsonValue(), tags: fc.jsonValue(), notes: fc.jsonValue(), photos: fc.jsonValue() }, { requiredKeys: [] });
    await fc.assert(
      fc.property(junk, (j) => {
        const bad: CycleEvent = Object.assign(save(1, "p", "t"), { postId: undefined, title: undefined }, j);
        for (const p of reduce([bad]).savedPosts) {
          expect(typeof p.id === "string" && typeof p.title === "string" && typeof p.notes === "string").toBe(true);
          expect(p.tags.every((t) => typeof t === "string")).toBe(true);
        }
      })
    );
  });

  it("knows when saving would change nothing", () => {
    const [a] = reduce([save(1, "p", "t", ["x"])]).savedPosts;
    if (a === undefined) throw new Error("no post");
    expect(samePost(a, { ...a })).toBe(true);
    expect(samePost(a, { ...a, notes: "m" })).toBe(false);
    expect(samePost(a, { ...a, photos: [{ id: "x", alt: "bow" }] })).toBe(false);
  });
});
