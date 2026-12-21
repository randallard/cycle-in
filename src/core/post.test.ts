// Story W2: posts built to cycle-in-site's rules (its ADR-0012 and parsePost), and recorded in the log.
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import type { CycleEvent } from "./events";
import type { PostDraft } from "./post";
import { MAX_LINK, checkDraft, fitsInLink, itemSlugFor, localIso, newFileUrl, postDir, postMarkdown, slugify, uploadUrl } from "./post";
import { reduce } from "./reduce";
import { cleanAuthor } from "./site";

// cycle-in-site's own patterns (src/core/post.ts and text.ts there).
const POST_DIR = /^\d{4}-\d{2}-\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/;
const KNOWN = ["format", "title", "date", "item", "item_name", "category", "tags", "video", "images", "author"];
const IMAGE_FILE = /^[A-Za-z0-9][A-Za-z0-9._-]*\.(?:jpe?g|png|webp|gif|avif)$/i;

const anyText = fc.string({ maxLength: 40 });
const draft: fc.Arbitrary<PostDraft> = fc.record({
  title: fc.oneof(anyText, fc.constantFrom("Cello: scales", 'He said "go"', "---", "- [x]", "a: b # c", "émigré ½")),
  item: anyText,
  itemName: anyText,
  category: anyText,
  tags: fc.array(anyText, { maxLength: 4 }),
  video: fc.option(fc.constantFrom("https://youtu.be/aqz-KE-bpKQ", "javascript:x", ""), { nil: undefined }),
  notes: fc.oneof(anyText, fc.constantFrom("line one\r\nline two", "<script>x</script>", "---\nnot a header")),
  images: fc.option(fc.array(fc.record({ file: anyText, alt: fc.oneof(anyText, fc.constantFrom('a "b": c', "#x, [y]")) }), { maxLength: 7 }), { nil: undefined }),
});
// Your name for posts (ADR-0054), as the reducer keeps it: tidied, or none.
const author = fc.option(fc.oneof(anyText, fc.constantFrom("Sam Partner", 'Ry "the" K: #1', "---")), { nil: undefined }).map((a) => cleanAuthor(a));
const when = fc.date({ min: new Date("2020-01-01"), max: new Date("2030-01-01"), noInvalidDate: true });

/** Read a header the way the site does, for the shapes postMarkdown writes: `key: <JSON>` lines. */
function readHeader(md: string): Record<string, unknown> {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(md);
  if (m === null) throw new Error("no header");
  const out: Record<string, unknown> = {};
  for (const line of (m[1] ?? "").split("\n")) {
    const i = line.indexOf(": ");
    const key = line.slice(0, i);
    const raw = line.slice(i + 2);
    out[key] = JSON.parse(raw);
  }
  return out;
}

describe("a post", () => {
  it("that passes checkDraft has only the site's fields, each in the form it requires", async () => {
    await fc.assert(
      fc.property(draft, when, author, (d, at, a) => {
        const c = checkDraft(d);
        if (!c.ok) return;
        const md = postMarkdown(c.draft, localIso(at), a);
        const h = readHeader(md);
        for (const k of Object.keys(h)) expect(KNOWN).toContain(k);
        // cycle-in-site's ADR-0016: format 2 only to carry an author, and format 1 never has one.
        expect(h["format"]).toBe(a === undefined ? 1 : 2);
        expect(h["author"]).toBe(a);
        expect(typeof h["title"] === "string" && h["title"].trim() !== "").toBe(true);
        expect(typeof h["date"] === "string" && ISO_DATE.test(h["date"])).toBe(true);
        expect(typeof h["item"] === "string" && SLUG.test(h["item"])).toBe(true);
        expect(typeof h["category"] === "string" && h["category"].trim() !== "").toBe(true);
        if (h["tags"] !== undefined) expect(Array.isArray(h["tags"])).toBe(true);
        if (h["images"] !== undefined) {
          const imgs: unknown = h["images"];
          expect(Array.isArray(imgs) && imgs.length > 0 && imgs.length <= 6).toBe(true);
          for (const [i, img] of (Array.isArray(imgs) ? imgs : []).entries()) {
            const o: unknown = img;
            const file: unknown = typeof o === "object" && o !== null ? Reflect.get(o, "file") : undefined;
            const alt: unknown = typeof o === "object" && o !== null ? Reflect.get(o, "alt") : undefined;
            expect(typeof o === "object" && o !== null ? Object.keys(o) : []).toEqual(["file", "alt"]);
            expect(file).toBe(`photo-${String(i + 1)}.jpg`);
            expect(typeof file === "string" && IMAGE_FILE.test(file)).toBe(true);
            expect(alt).toBe(c.draft.images?.[i]?.alt);
            expect(typeof alt === "string" && alt.trim() !== "").toBe(true);
          }
        } else expect(c.draft.images).toBeUndefined();
        if (h["video"] !== undefined) expect(typeof h["video"] === "string" && /^https?:\/\//.test(h["video"])).toBe(true);
        expect(h["title"]).toBe(c.draft.title);
        // The notes come after the header, untouched apart from line endings and trimming.
        expect(md.slice(md.indexOf("\n---\n") + 5)).toBe(c.draft.notes === "" ? "" : `${c.draft.notes}\n`);
      })
    );
  });

  it("has a folder the site accepts, never one already taken", async () => {
    await fc.assert(
      fc.property(when, anyText, fc.array(fc.nat({ max: 3 }), { maxLength: 4 }), (at, title, extra) => {
        const first = postDir(at, title, new Set());
        const taken = new Set([first, ...extra.map((n) => `${first}-${String(n + 2)}`)]);
        const next = postDir(at, title, taken);
        expect(first).toMatch(POST_DIR);
        expect(next).toMatch(POST_DIR);
        expect(taken.has(next)).toBe(false);
        expect(first.slice(0, 10)).toBe(localIso(at).slice(0, 10));
      })
    );
  });

  it("slugs like the site does", () => {
    expect(slugify("Cello Scales: 2 octaves!")).toBe("cello-scales-2-octaves");
    expect(slugify("Émigré")).toBe("emigre");
    expect(slugify("!!!")).toBe("untitled");
  });

  it("refuses a missing title, a non-web video, and too many or too long tags", () => {
    const ok: PostDraft = { title: "T", item: "x", itemName: "X", category: "C", tags: [], notes: "" };
    expect(checkDraft({ ...ok, title: "  " })).toEqual({ ok: false, error: "A post needs a title." });
    expect(checkDraft({ ...ok, video: "javascript:alert(1)" }).ok).toBe(false);
    expect(checkDraft({ ...ok, tags: Array.from({ length: 11 }, (_, i) => `t${String(i)}`) }).ok).toBe(false);
    expect(checkDraft({ ...ok, tags: ["x".repeat(41)] }).ok).toBe(false);
    expect(checkDraft({ ...ok, images: [{ file: "x.jpg", alt: " " }] })).toEqual({ ok: false, error: "Say what photo 1 shows, for people who can't see it." });
    expect(checkDraft({ ...ok, images: Array.from({ length: 7 }, () => ({ file: "x", alt: "a" })) }).ok).toBe(false);
    const withPhotos = checkDraft({ ...ok, images: [{ file: "IMG_0042.HEIC", alt: " my\n cello " }] });
    expect(withPhotos.ok && withPhotos.draft.images).toEqual([{ file: "photo-1.jpg", alt: "my cello" }]);
    const none = checkDraft({ ...ok, images: [] });
    expect(none.ok && "images" in none.draft).toBe(false);
    const c = checkDraft({ ...ok, tags: ["Cello", "cello", " "], video: " " });
    expect(c.ok && c.draft.tags).toEqual(["Cello"]);
    expect(c.ok && c.draft.video).toBeUndefined();
  });

  it("opens GitHub's new-file page with the post, or empty when it's too long for a link", () => {
    const site = { owner: "me", repo: "my-site" };
    const url = new URL(newFileUrl(site, "2026-12-14-hi", "---\ntitle: \"a&b\"\n---\n"));
    expect(`${url.origin}${url.pathname}`).toBe("https://github.com/me/my-site/new/main");
    expect(url.searchParams.get("filename")).toBe("posts/2026-12-14-hi/index.md");
    expect(url.searchParams.get("value")).toBe('---\ntitle: "a&b"\n---\n');
    expect(new URL(newFileUrl(site, "2026-12-14-hi", "x", false)).searchParams.has("value")).toBe(false);
    expect(fitsInLink(site, "2026-12-14-hi", "x".repeat(MAX_LINK))).toBe(false);
    expect(uploadUrl(site, "2026-12-14-hi")).toBe("https://github.com/me/my-site/upload/main/posts/2026-12-14-hi");
  });
});

describe("published posts in the log", () => {
  const ev = (id: string, body: Partial<Extract<CycleEvent, { kind: "post-published" }>>): CycleEvent => ({
    id,
    at: `2026-12-14T10:00:0${id}Z`,
    v: 1,
    kind: "post-published",
    itemId: "i1",
    dir: "2026-12-14-cello",
    title: "Cello",
    item: "cello",
    ...body,
  });
  it("keeps each folder once, skips malformed ones, and the item keeps its first slug", () => {
    const state = reduce([
      ev("1", {}),
      ev("2", {}), // the same folder again
      ev("3", { dir: "not a folder" }),
      ev("4", { item: "Not A Slug" }),
      ev("5", { dir: "2026-12-14-cello-2", item: "cello-renamed", entryId: "e9" }),
    ]);
    expect(state.posts.map((p) => [p.dir, p.item, p.entryId])).toEqual([
      ["2026-12-14-cello", "cello", undefined],
      ["2026-12-14-cello-2", "cello-renamed", "e9"],
    ]);
    expect(itemSlugFor(state.posts, "i1", "Cello (renamed)")).toBe("cello");
    expect(itemSlugFor(state.posts, "other", "Piano Scales")).toBe("piano-scales");
  });

  it("keeps a post about a category (ADR-0049), and drops one about nothing", () => {
    const about = (id: string, dir: string, what: object): CycleEvent => ({ id, at: `2026-12-14T11:00:0${id}Z`, v: 1, kind: "post-published", dir, title: "Music", item: "music", ...what });
    const state = reduce([about("1", "2026-12-14-music", { category: "Music", entryId: "e1" }), about("2", "2026-12-14-nothing", {})]);
    expect(state.posts).toEqual([{ category: "Music", dir: "2026-12-14-music", title: "Music", item: "music", entryId: "e1", at: "2026-12-14T11:00:01Z" }]);
  });
});
