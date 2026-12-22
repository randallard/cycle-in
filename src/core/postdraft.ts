// Story W13 (ADR-0050): the post being written, as this device keeps it between reloads. Text here;
// its photos are in a small database of their own, by id. Pure: to and from the stored string.
import { parseSite } from "./site";

export interface DraftFields {
  title: string;
  tags: string;
  video: string;
  notes: string;
}

export interface SavedDraft {
  /** The saved post it's a change to (ADR-0051), if any. */
  postId?: string;
  itemId?: string;
  category?: string;
  entryId?: string;
  fields: DraftFields;
  photos: { id: string; alt: string }[];
  /** Set once it was previewed: the folder and date it may already be committed under on GitHub, so
   * the same preview comes back, not a new one. */
  previewed?: { dir: string; date: string };
  /** Story W20 (ADR-0055): the site picked for it, as its repo's address. */
  site?: string;
}

const get = (v: unknown, key: string): unknown => (typeof v === "object" && v !== null ? Reflect.get(v, key) : undefined);
const text = (v: unknown): string | undefined => (typeof v === "string" ? v : undefined);

export const serializeDraft = (d: SavedDraft): string => JSON.stringify(d);

/** Read a stored draft; anything that isn't one, or that's about nothing, reads as none. */
export function parseDraft(stored: string | undefined): SavedDraft | undefined {
  if (stored === undefined) return undefined;
  let v: unknown;
  try {
    v = JSON.parse(stored);
  } catch {
    return undefined;
  }
  const postId = text(get(v, "postId"));
  const itemId = text(get(v, "itemId"));
  const category = text(get(v, "category"));
  const entryId = text(get(v, "entryId"));
  const f = get(v, "fields");
  const [title, tags, video, notes] = [text(get(f, "title")), text(get(f, "tags")), text(get(f, "video")), text(get(f, "notes"))];
  if (itemId === undefined && category === undefined) return undefined;
  if (title === undefined || tags === undefined || video === undefined || notes === undefined) return undefined;
  const list = get(v, "photos");
  const photos: SavedDraft["photos"] = [];
  for (const p of Array.isArray(list) ? list : []) {
    const id = text(get(p, "id"));
    if (id !== undefined) photos.push({ id, alt: text(get(p, "alt")) ?? "" });
  }
  const dir = text(get(get(v, "previewed"), "dir"));
  const date = text(get(get(v, "previewed"), "date"));
  const site = text(get(v, "site"));
  return {
    ...(postId !== undefined ? { postId } : {}),
    ...(itemId !== undefined ? { itemId } : {}),
    ...(category !== undefined ? { category } : {}),
    ...(entryId !== undefined ? { entryId } : {}),
    fields: { title, tags, video, notes },
    photos,
    ...(dir !== undefined && date !== undefined ? { previewed: { dir, date } } : {}),
    ...(site !== undefined && parseSite(site) !== undefined ? { site } : {}),
  };
}
