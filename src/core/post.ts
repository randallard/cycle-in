// Story W2 (ADR-0035, ADR-0042): a post for your public site, built to cycle-in-site's own rules
// (its ADR-0012 and `parsePost`): the folder `posts/YYYY-MM-DD-slug/`, an `index.md` with a header
// of known fields, then the notes. Pure: what goes public is a function of the draft.
import type { Site } from "./site";
import { repoUrl } from "./site";

export const POST_FORMAT = 1;
export const MAX_TITLE = 120;
export const MAX_TAGS = 10;
export const MAX_TAG = 40;
export const MAX_BODY = 5000;
/** Past this, a prefilled-file link may be cut off; the text is copied to paste instead. */
export const MAX_LINK = 7000;

export interface PostDraft {
  title: string;
  /** The item's slug on the site: its page gathers every post with it. */
  item: string;
  itemName: string;
  category: string;
  tags: string[];
  video?: string | undefined;
  notes: string;
}

/** A URL-safe slug, exactly as cycle-in-site makes them (its `slugify`). */
export function slugify(s: string): string {
  const slug = s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug === "" ? "untitled" : slug;
}

const two = (n: number): string => String(n).padStart(2, "0");

/** The local date and time with its offset (`2026-12-14T09:05:00-08:00`): the site keeps the
 * author's own wall-clock time. */
export function localIso(at: Date): string {
  const off = -at.getTimezoneOffset();
  const sign = off >= 0 ? "+" : "-";
  const a = Math.abs(off);
  return `${String(at.getFullYear())}-${two(at.getMonth() + 1)}-${two(at.getDate())}T${two(at.getHours())}:${two(at.getMinutes())}:${two(at.getSeconds())}${sign}${two(Math.floor(a / 60))}:${two(a % 60)}`;
}

/** The post's folder: the local date and the title's slug (at most 50 characters), with `-2`, `-3`…
 * when a post already has that folder. */
export function postDir(at: Date, title: string, taken: ReadonlySet<string>): string {
  const day = localIso(at).slice(0, 10);
  const slug = slugify(title).slice(0, 50).replace(/-+$/, "") || "untitled";
  const base = `${day}-${slug}`;
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) if (!taken.has(`${base}-${String(n)}`)) return `${base}-${String(n)}`;
}

const isWeb = (s: string): boolean => {
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
};

/** The draft cleaned up, or what's wrong with it, in words for the person. */
export function checkDraft(d: PostDraft): { ok: true; draft: PostDraft } | { ok: false; error: string } {
  const title = d.title.trim();
  if (title === "") return { ok: false, error: "A post needs a title." };
  if (title.length > MAX_TITLE) return { ok: false, error: `A title is at most ${String(MAX_TITLE)} characters.` };
  const tags: string[] = [];
  for (const t of d.tags.map((x) => x.trim()).filter((x) => x !== "")) {
    if (t.length > MAX_TAG) return { ok: false, error: `A tag is at most ${String(MAX_TAG)} characters.` };
    if (!tags.some((x) => slugify(x) === slugify(t))) tags.push(t);
  }
  if (tags.length > MAX_TAGS) return { ok: false, error: `At most ${String(MAX_TAGS)} tags.` };
  const video = d.video?.trim() ?? "";
  if (video !== "" && !isWeb(video)) return { ok: false, error: "The video is a web link, starting https://." };
  const notes = d.notes.replace(/\r\n/g, "\n").trim();
  if (notes.length > MAX_BODY) return { ok: false, error: `Notes are at most ${String(MAX_BODY)} characters.` };
  const category = d.category.trim();
  return {
    ok: true,
    draft: {
      title,
      item: slugify(d.item),
      itemName: d.itemName.trim() || title,
      category: category === "" ? "Uncategorized" : category,
      tags,
      ...(video !== "" ? { video } : {}),
      notes,
    },
  };
}

/** A YAML string: JSON's double-quoted strings are valid YAML, so every value is quoted that way
 * and nothing in a title or tag can be read as YAML syntax. */
const q = (s: string): string => JSON.stringify(s);

/** The post's `index.md`, header and notes, exactly as it will be committed. */
export function postMarkdown(d: PostDraft, date: string): string {
  const lines = [
    "---",
    `format: ${String(POST_FORMAT)}`,
    `title: ${q(d.title)}`,
    `date: ${q(date)}`,
    `item: ${q(d.item)}`,
    `item_name: ${q(d.itemName)}`,
    `category: ${q(d.category)}`,
    ...(d.tags.length > 0 ? [`tags: [${d.tags.map(q).join(", ")}]`] : []),
    ...(d.video !== undefined ? [`video: ${q(d.video)}`] : []),
    "---",
    "",
  ];
  return `${lines.join("\n")}${d.notes === "" ? "" : `${d.notes}\n`}`;
}

/** GitHub's new-file page in the site repo, holding the post (ADR-0035). Without `withText`, the
 * page opens empty, for a post too long to carry in a link. */
export function newFileUrl(site: Site, dir: string, markdown: string, withText = true): string {
  const q = new URLSearchParams({ filename: `posts/${dir}/index.md` });
  if (withText) q.set("value", markdown);
  return `${repoUrl(site)}/new/main?${q.toString()}`;
}

/** Whether the post fits in a link. */
export const fitsInLink = (site: Site, dir: string, markdown: string): boolean =>
  newFileUrl(site, dir, markdown).length <= MAX_LINK;

/** The item's slug on the site: the one its first post used, so renaming the item doesn't split its
 * page; otherwise from its name. */
export function itemSlugFor(posts: readonly { itemId: string; item: string }[], itemId: string, name: string): string {
  return posts.find((p) => p.itemId === itemId)?.item ?? slugify(name);
}
