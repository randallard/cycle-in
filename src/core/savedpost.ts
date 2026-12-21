// Story W10 (ADR-0051): posts saved for later, or just for you, folded from the log. The words are in
// the events; photos are only ids here, and a device may have a post without its pictures.
import type { CycleEvent } from "./events";
import type { SavedPost } from "./types";
import { parseSite } from "./site";

const get = (v: unknown, key: string): unknown => (typeof v === "object" && v !== null ? Reflect.get(v, key) : undefined);
const text = (v: unknown): string | undefined => (typeof v === "string" ? v : undefined);

/** A `post-saved` event as a post, or undefined when it's not well formed (a bundle's payloads
 * aren't checked on import). */
export function savedPostOf(e: CycleEvent): SavedPost | undefined {
  const v: unknown = e;
  const id = text(get(v, "postId"));
  const itemId = text(get(v, "itemId"));
  const category = text(get(v, "category"));
  const entryId = text(get(v, "entryId"));
  const title = text(get(v, "title"));
  const video = text(get(v, "video"));
  const notes = text(get(v, "notes"));
  const site = text(get(v, "site"));
  const tags = get(v, "tags");
  const list = get(v, "photos");
  if (id === undefined || id === "" || title === undefined || notes === undefined) return undefined;
  if (itemId === undefined && category === undefined) return undefined;
  const photos: SavedPost["photos"] = [];
  for (const p of Array.isArray(list) ? list : []) {
    const pid = text(get(p, "id"));
    if (pid !== undefined && pid !== "" && !photos.some((x) => x.id === pid)) photos.push({ id: pid, alt: text(get(p, "alt")) ?? "" });
  }
  return {
    id,
    ...(itemId !== undefined ? { itemId } : { category: category ?? "" }),
    ...(entryId !== undefined ? { entryId } : {}),
    title,
    tags: (Array.isArray(tags) ? tags : []).flatMap((t) => text(t) ?? []),
    ...(video !== undefined ? { video } : {}),
    notes,
    photos,
    ...(site !== undefined && parseSite(site) !== undefined ? { site } : {}),
    at: e.at,
  };
}

/** The saved posts, oldest save first, and the photo ids none of them has any more. Events in their
 * total order: the latest save is the post; publishing or deleting one ends it for good, so a late
 * save from another device doesn't bring it back. */
export function foldSavedPosts(events: readonly CycleEvent[]): { savedPosts: SavedPost[]; droppedPostPhotos: string[] } {
  const posts = new Map<string, SavedPost>();
  const ended = new Set<string>();
  const seen = new Set<string>();
  for (const e of events) {
    if (e.kind === "post-saved") {
      const p = savedPostOf(e);
      if (p === undefined) continue;
      for (const ph of p.photos) seen.add(ph.id);
      posts.delete(p.id);
      posts.set(p.id, p);
    } else if (e.kind === "post-deleted" || e.kind === "post-published") {
      const id: unknown = e.postId;
      if (typeof id === "string") ended.add(id);
    }
  }
  const savedPosts = [...posts.values()].filter((p) => !ended.has(p.id));
  const kept = new Set(savedPosts.flatMap((p) => p.photos.map((x) => x.id)));
  return { savedPosts, droppedPostPhotos: [...seen].filter((id) => !kept.has(id)) };
}

/** Whether saving would change nothing. */
export function samePost(a: Omit<SavedPost, "id" | "at">, b: Omit<SavedPost, "id" | "at">): boolean {
  const key = (p: Omit<SavedPost, "id" | "at">): string =>
    JSON.stringify([p.itemId, p.category, p.entryId, p.title, p.tags, p.video, p.notes, p.photos.map((x) => [x.id, x.alt]), p.site]);
  return key(a) === key(b);
}
