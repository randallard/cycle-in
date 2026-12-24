/** Story M4: the photos' own export file, apart from the event bundle (which is unchanged), the
 * limit of 35, and the style question on import. Pure: the shell turns photos into JPEG text and
 * back; this writes and reads the file, merges, and decides what to ask. */
import { isWebLink } from "./checkin";
import type { BackdropStyle, Subject } from "./backdrop";
import { BACKDROP_STYLES, clampSubject } from "./backdrop";
import type { Credit } from "./photosearch";

export const PHOTOS_FORMAT = "cycle-in-photos";
export const PHOTOS_VERSION = 1;

/** At most this many photos on a device (Ryan, 2026-12-13). */
export const MAX_PHOTOS = 35;

/** Over this, a photos file may be too big to email (some providers stop at 20 MB). */
export const EMAIL_SAFE_BYTES = 20 * 1024 * 1024;

/** One photo as the file carries it. `jpeg` is the photo itself, as base64; absent for a photo
 * shown from its link, which then needs `link`. Its tone isn't carried: the importing device
 * measures it again from the picture. */
export interface PhotoRecord {
  readonly id: string;
  readonly addedAt: string;
  readonly width: number;
  readonly height: number;
  readonly subject: Subject;
  readonly link?: string;
  readonly credit?: Credit;
  readonly jpeg?: string;
  /** Story J2 (ADR-0080). Ignored by copies older than it. */
  readonly private?: true;
}

/** Story W10 (ADR-0051): a saved post's photo, by the id the post knows it by. Apart from the
 * backgrounds, and not counted in their limit. */
export interface PostPhotoRecord {
  readonly id: string;
  readonly jpeg: string;
}

export interface PhotosFile {
  /** The exporting device's style, only so import can ask (M4). */
  readonly style?: BackdropStyle;
  readonly photos: readonly PhotoRecord[];
  /** Absent from files made before story W10, and ignored by copies older than it. */
  readonly postPhotos: readonly PostPhotoRecord[];
  /** Records in the file that couldn't be used. */
  readonly skipped: number;
}

/** The file's text. Photos in the order given; the caller passes them oldest first. */
export function serializePhotos(photos: readonly PhotoRecord[], style: BackdropStyle, exportedAt: string, postPhotos: readonly PostPhotoRecord[] = []): string {
  return JSON.stringify({ format: PHOTOS_FORMAT, photosVersion: PHOTOS_VERSION, exportedAt, style, photos, ...(postPhotos.length > 0 ? { postPhotos } : {}) });
}

/** Which kind of cycle-in file a parsed JSON value is, by its `format`. */
export function formatOf(json: unknown): string | undefined {
  if (typeof json !== "object" || json === null) return undefined;
  const f: unknown = Reflect.get(json, "format");
  return typeof f === "string" ? f : undefined;
}

const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

const text = (o: object, k: string): string | undefined => {
  const v: unknown = Reflect.get(o, k);
  return typeof v === "string" && v.trim() !== "" ? v : undefined;
};
const web = (o: object, k: string): string | undefined => {
  const v = text(o, k);
  return v !== undefined && isWebLink(v) ? v : undefined;
};
const positive = (o: object, k: string): number | undefined => {
  const v: unknown = Reflect.get(o, k);
  return typeof v === "number" && Number.isInteger(v) && v > 0 ? v : undefined;
};

/** A credit as a file carries it, or undefined if it lacks a web page, a site or a licence. */
export function creditOf(v: unknown): Credit | undefined {
  if (typeof v !== "object" || v === null) return undefined;
  const pageUrl = web(v, "pageUrl");
  const site = text(v, "site");
  const licence = text(v, "licence");
  if (pageUrl === undefined || site === undefined || licence === undefined) return undefined;
  const title = text(v, "title");
  const by = text(v, "by");
  const byUrl = web(v, "byUrl");
  const siteUrl = web(v, "siteUrl");
  const licenceUrl = web(v, "licenceUrl");
  return {
    pageUrl,
    site,
    licence,
    ...(title !== undefined ? { title } : {}),
    ...(by !== undefined ? { by } : {}),
    ...(byUrl !== undefined ? { byUrl } : {}),
    ...(siteUrl !== undefined ? { siteUrl } : {}),
    ...(licenceUrl !== undefined ? { licenceUrl } : {}),
  };
}

const jpegOf = (o: object): string | undefined => {
  const j = text(o, "jpeg");
  return j !== undefined && j.length % 4 === 0 && BASE64.test(j) ? j : undefined;
};

/** One record, or undefined if it can't be used: no id or size, or neither a picture nor a link. */
export function recordOf(v: unknown): PhotoRecord | undefined {
  if (typeof v !== "object" || v === null) return undefined;
  const id = text(v, "id");
  const width = positive(v, "width");
  const height = positive(v, "height");
  if (id === undefined || width === undefined || height === undefined) return undefined;
  const jpeg = jpegOf(v);
  const link = web(v, "link");
  if (jpeg === undefined && link === undefined) return undefined;
  const s: unknown = Reflect.get(v, "subject");
  const sx: unknown = typeof s === "object" && s !== null ? Reflect.get(s, "x") : undefined;
  const sy: unknown = typeof s === "object" && s !== null ? Reflect.get(s, "y") : undefined;
  const subject = clampSubject({ x: typeof sx === "number" ? sx : 0.5, y: typeof sy === "number" ? sy : 0.5 });
  const credit = creditOf(Reflect.get(v, "credit"));
  return {
    id,
    addedAt: text(v, "addedAt") ?? "",
    width,
    height,
    subject,
    ...(link !== undefined ? { link } : {}),
    ...(credit !== undefined ? { credit } : {}),
    ...(jpeg !== undefined ? { jpeg } : {}),
    ...(Reflect.get(v, "private") === true ? { private: true as const } : {}),
  };
}

/** Read a photos file. Throws, with a reason fit for the person, when it isn't one this app reads;
 * a bad record inside is skipped and counted instead. */
export function parsePhotos(raw: string): PhotosFile {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    throw new Error("That file isn't a cycle-in file.");
  }
  if (formatOf(json) !== PHOTOS_FORMAT || typeof json !== "object" || json === null) {
    throw new Error("That file isn't a cycle-in photos file.");
  }
  const version: unknown = Reflect.get(json, "photosVersion");
  if (version !== PHOTOS_VERSION) {
    throw new Error("That photos file is from a newer cycle-in. Update this one (reload the page), then import it again.");
  }
  const list: unknown = Reflect.get(json, "photos");
  if (!Array.isArray(list)) throw new Error("That photos file has no photos in it.");
  const s: unknown = Reflect.get(json, "style");
  const style = BACKDROP_STYLES.find((x) => x === s);
  const photos: PhotoRecord[] = [];
  const seen = new Set<string>();
  let skipped = 0;
  for (const r of list) {
    const p = recordOf(r);
    if (p === undefined || seen.has(p.id)) skipped++;
    else {
      seen.add(p.id);
      photos.push(p);
    }
  }
  const ofPosts: unknown = Reflect.get(json, "postPhotos");
  const postPhotos: PostPhotoRecord[] = [];
  for (const r of Array.isArray(ofPosts) ? ofPosts : []) {
    const o: unknown = r;
    const id = typeof o === "object" && o !== null ? text(o, "id") : undefined;
    const jpeg = typeof o === "object" && o !== null ? jpegOf(o) : undefined;
    if (id === undefined || jpeg === undefined || postPhotos.some((p) => p.id === id)) skipped++;
    else postPhotos.push({ id, jpeg });
  }
  return { ...(style !== undefined ? { style } : {}), photos, postPhotos, skipped };
}

export interface Merge<T extends { readonly id: string }> {
  /** To add, in the file's order. */
  readonly add: readonly T[];
  /** Already on this device. */
  readonly already: number;
  /** Didn't fit under the limit. */
  readonly over: number;
}

/** What importing adds: photos not already here, in order, until the device holds `max`. */
export function mergePhotos<T extends { readonly id: string }>(here: readonly string[], incoming: readonly T[], max = MAX_PHOTOS): Merge<T> {
  const have = new Set(here);
  const add: T[] = [];
  let already = 0;
  let over = 0;
  for (const p of incoming) {
    if (have.has(p.id)) already++;
    else if (have.size >= max) over++;
    else {
      have.add(p.id);
      add.push(p);
    }
  }
  return { add, already, over };
}

/** What a set of photos looks like, for "changed since the last backup": which photos, where each
 * one's subject is, and which are private. Derived, never stored as a flag that could drift. */
export function photosFingerprint(photos: readonly { readonly id: string; readonly subject: Subject; readonly private?: true }[], postPhotoIds: readonly string[] = []): string {
  return [...photos.map((p) => `${p.id}@${p.subject.x.toFixed(3)},${p.subject.y.toFixed(3)}${p.private === true ? ",private" : ""}`), ...postPhotoIds.map((id) => `post:${id}`)]
    .sort()
    .join("|");
}

/** Whether the photos have changed since they were last backed up (`backedUp`, the fingerprint
 * then, if ever). Saved posts' photos count (ADR-0051). No photos and no backup is nothing to back up. */
export function photosChanged(now: string, backedUp: string | undefined): boolean {
  return backedUp === undefined ? now !== "" : now !== backedUp;
}

/** The question import asks about the style, or undefined when there's nothing to ask: the file
 * doesn't say, or this device already shows photos that way. `here` is undefined when this device
 * has never chosen. */
export function styleQuestion(
  there: BackdropStyle | undefined,
  here: BackdropStyle | undefined
): { readonly there: BackdropStyle; readonly here?: BackdropStyle } | undefined {
  if (there === undefined || there === here) return undefined;
  return here === undefined ? { there } : { there, here };
}
