/**
 * Story M1, a photo behind the app (pure). Where a photo sits on the screen, how see-through the
 * frosted panels can be over it while text holds WCAG AA (ADR-0032), what kind of link was pasted,
 * and the Background dialog's own state. The photos themselves live in their own IndexedDB
 * database (ADR-0031); nothing here touches it.
 */
import { AA, luminance, over } from "./contrast";
import type { Rgb } from "./contrast";

/** How the photo sits behind the app, chosen per device (a setting of this browser, not an event). */
export type BackdropStyle = "frost" | "window" | "none";
export const BACKDROP_STYLES: readonly BackdropStyle[] = ["frost", "window", "none"];

/** The style a stored value names, or frosted panels, the default. */
export function parseStyle(s: string | null): BackdropStyle {
  return BACKDROP_STYLES.find((x) => x === s) ?? "frost";
}

/** Any photo is resized on the device to at most this many pixels on its long side (M1). */
export const MAX_SIDE = 2000;

export interface Size {
  readonly width: number;
  readonly height: number;
}

/** Where the subject is, as fractions of the photo's width and height (0–1 each). */
export interface Subject {
  readonly x: number;
  readonly y: number;
}

export const CENTRE: Subject = { x: 0.5, y: 0.5 };

const unit = (n: number): number => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0.5);

/** A subject point held inside the photo. */
export function clampSubject(s: Subject): Subject {
  return { x: unit(s.x), y: unit(s.y) };
}

/** The subject a tap at (`px`, `py`) on a box of `box` size names. */
export function subjectAt(px: number, py: number, box: Size): Subject {
  return clampSubject({ x: px / box.width, y: py / box.height });
}

/** The size that fits inside `max` on the long side, keeping the shape; never larger than `s`. */
export function fitWithin(s: Size, max = MAX_SIDE): Size {
  const long = Math.max(s.width, s.height);
  if (long <= max) return { width: s.width, height: s.height };
  const k = max / long;
  return { width: Math.max(1, Math.round(s.width * k)), height: Math.max(1, Math.round(s.height * k)) };
}

/** Fill the screen (cropped), or show the whole photo with a blurred copy filling the sides. */
export type Fit = "cover" | "whole";

/** The share of the photo a fill-the-screen crop keeps, 0–1. */
export function coverKeeps(photo: Size, view: Size): number {
  const r = photo.width / photo.height / (view.width / view.height);
  return Math.min(r, 1 / r);
}

/**
 * A tall photo on a wide screen, where filling would crop away more than half of it, shows whole
 * (M1: a phone photo on a computer). A wide photo on a tall screen still fills, centred on its
 * subject: shown whole on a phone it's a thin strip, mostly behind the panels (seen 2026-12-13).
 */
export function fitFor(photo: Size, view: Size): Fit {
  const taller = photo.height / photo.width > view.height / view.width;
  return taller && coverKeeps(photo, view) < 0.5 ? "whole" : "cover";
}

/**
 * The CSS `object-position` (as percentages) that puts the subject in the middle of a filled
 * screen, or as near it as the photo's edges allow. CSS reads `p%` as "the point p% across the
 * photo sits p% across the box", so centring a subject needs this sum rather than the subject's
 * own fractions.
 */
export function coverPosition(subject: Subject, photo: Size, view: Size): { x: number; y: number } {
  const s = clampSubject(subject);
  const scale = Math.max(view.width / photo.width, view.height / photo.height);
  const axis = (frac: number, img: number, box: number): number => {
    const spare = img * scale - box; // how far the photo overhangs the box on this axis
    if (spare <= 1e-9) return 50;
    const offset = Math.min(spare, Math.max(0, frac * img * scale - box / 2)); // overhang cut off the start
    return (offset / spare) * 100;
  };
  return { x: axis(s.x, photo.width, view.width), y: axis(s.y, photo.height, view.height) };
}

// ── frosted panels that keep text readable (ADR-0032) ─────────────────────────────────────────

/** The lightest and darkest colour of a photo once blurred, channel by channel. */
export interface Tone {
  readonly light: Rgb;
  readonly dark: Rgb;
}

/** What's assumed of a photo whose pixels can't be read (one shown from its link): anything. */
export const ANY_TONE: Tone = { light: [255, 255, 255], dark: [0, 0, 0] };

/** The tone of a downscaled copy of a photo (RGBA bytes, as a canvas gives them). Each downscaled
 * pixel averages a patch of the photo no bigger than the panels' blur. */
export function toneOf(rgba: ArrayLike<number>): Tone {
  const light = [0, 0, 0];
  const dark = [255, 255, 255];
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      const v = rgba[i + c] ?? 0;
      if (v > (light[c] ?? 0)) light[c] = v;
      if (v < (dark[c] ?? 255)) dark[c] = v;
    }
  }
  if (rgba.length < 4) return ANY_TONE;
  return { light: [light[0] ?? 255, light[1] ?? 255, light[2] ?? 255], dark: [dark[0] ?? 0, dark[1] ?? 0, dark[2] ?? 0] };
}

/** Held a little above AA, so the browser's 8-bit rounding of the blend can't tip a ratio under. */
const TARGET = AA + 0.1;

/**
 * The lowest contrast `ink` gets anywhere on a panel of colour `panel` at opacity `alpha` over a
 * photo of tone `tone`. Blending is channel by channel and luminance rises with every channel, so
 * the panel's luminance over the photo spans exactly the range between its blend over the darkest
 * and over the lightest corner. If that range holds the ink's own luminance, somewhere the text
 * vanishes.
 */
export function worstContrast(ink: Rgb, panel: Rgb, alpha: number, tone: Tone): number {
  const lo = luminance(over(panel, alpha, tone.dark));
  const hi = luminance(over(panel, alpha, tone.light));
  const li = luminance(ink);
  if (li >= lo && li <= hi) return 1;
  const near = li < lo ? lo : hi;
  return (Math.max(li, near) + 0.05) / (Math.min(li, near) + 0.05);
}

/**
 * How the photo is changed behind a frosted panel (ADR-0032), before the panel colour is laid over
 * it. Dark theme: dimmed, `brightness(level)`, so the photo keeps its contrast at a lower light.
 * Light theme: lifted toward white, `contrast(level)` then the brightness that brings white back to
 * white, so its darks become greys. `level` 1 leaves the photo as it is; 0 is black or white.
 */
export type PhotoShift = { readonly kind: "dim"; readonly level: number } | { readonly kind: "lift"; readonly level: number };

const unitByte = (v: number): number => Math.min(255, Math.max(0, v));

/** What a shift does to one channel (0–255), as the CSS filters compute it, in sRGB. */
export function shiftChannel(v: number, s: PhotoShift): number {
  if (s.kind === "dim") return unitByte(v * s.level);
  const k = 1 / (0.5 + 0.5 * s.level); // the brightness that keeps white white
  return unitByte(((v / 255 - 0.5) * s.level + 0.5) * k * 255);
}

/** A tone after a shift. Each shift rises with the channel, so the corners stay the corners. */
export function shiftTone(t: Tone, s: PhotoShift): Tone {
  const m = (c: Rgb): Rgb => [shiftChannel(c[0], s), shiftChannel(c[1], s), shiftChannel(c[2], s)];
  return { light: m(t.light), dark: m(t.dark) };
}

/** The CSS for a shift, to follow the blur in `backdrop-filter`. */
export function shiftCss(s: PhotoShift): string {
  const n = (x: number): string => String(Math.round(x * 1000) / 1000);
  return s.kind === "dim" ? `brightness(${n(s.level)})` : `contrast(${n(s.level)}) brightness(${n(1 / (0.5 + 0.5 * s.level))})`;
}

/** One theme's frosted panel: its colour and opacity, the text colours drawn on it over a photo,
 * and which way the photo is shifted behind it. */
export interface Frosting {
  readonly panel: Rgb;
  readonly alpha: number;
  readonly inks: readonly Rgb[];
  readonly shift: PhotoShift["kind"];
}

// Mirrors `src/ui/style.css`; `backdrop.test.ts` reads the stylesheet and fails if they drift. Over
// a photo the quieter text colours are stronger than the theme's own (ADR-0032): the faint greys
// are what forced the panels solid.
export const DARK: Frosting = {
  panel: [0x1c, 0x22, 0x2a],
  alpha: 0.3,
  inks: [[0xf1, 0xf3, 0xf5], [0xdd, 0xe2, 0xe6], [0xce, 0xd5, 0xdb], [0xff, 0xc8, 0x97]],
  shift: "dim",
};
export const LIGHT: Frosting = {
  panel: [0xff, 0xff, 0xff],
  alpha: 0.3,
  inks: [[0x0f, 0x14, 0x1a], [0x26, 0x2e, 0x37], [0x32, 0x3b, 0x46], [0x7a, 0x3a, 0x00]],
  shift: "lift",
};

/**
 * The shift for a photo: the most of the photo, in hundredths of `level` from 1 down, at which
 * every text colour holds AA over every part of it, through the panel. Level 0 always holds, since
 * a black or white backing is what the theme's own text is checked against.
 */
export function shiftFor(f: Frosting, tone: Tone): PhotoShift {
  for (let h = 100; h > 0; h--) {
    const s: PhotoShift = { kind: f.shift, level: h / 100 };
    const t = shiftTone(tone, s);
    if (f.inks.every((ink) => worstContrast(ink, f.panel, f.alpha, t) >= TARGET)) return s;
  }
  return { kind: f.shift, level: 0 };
}

/** Both themes' shift for a photo. */
export function frostFor(tone: Tone): { dark: PhotoShift; light: PhotoShift } {
  return { dark: shiftFor(DARK, tone), light: shiftFor(LIGHT, tone) };
}

// ── adding by link ────────────────────────────────────────────────────────────────────────────

/** Hosts whose share links open a page about the photo rather than the image itself. */
const PAGE_HOSTS = [
  "instagram.com",
  "photos.google.com",
  "photos.app.goo.gl",
  "facebook.com",
  "fb.com",
  "pinterest.com",
  "pin.it",
];

export type LinkKind =
  | { readonly kind: "image"; readonly url: string }
  | { readonly kind: "page"; readonly host: string }
  | { readonly kind: "invalid" };

/** What a pasted link is, before anything is fetched. */
export function classifyLink(text: string): LinkKind {
  let u: URL;
  try {
    u = new URL(text.trim());
  } catch {
    return { kind: "invalid" };
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return { kind: "invalid" };
  const host = u.hostname.toLowerCase();
  const page = PAGE_HOSTS.find((h) => host === h || host.endsWith(`.${h}`));
  return page !== undefined ? { kind: "page", host: page } : { kind: "image", url: u.href };
}

// ── which photo shows (story M2) ──────────────────────────────────────────────────────────

/**
 * The photo to show next: any but the one shown last, when there's another to show. `r` is a
 * number in [0, 1) from the shell, the only randomness, so the choice can be tested. Ids are
 * sorted first, so the same `r` gives the same photo whatever order the store returns them in.
 */
export function nextPhoto(ids: readonly string[], last: string | undefined, r: number): string | undefined {
  const all = [...new Set(ids)].sort();
  const pool = all.length > 1 ? all.filter((id) => id !== last) : all;
  if (pool.length === 0) return undefined;
  const i = Math.min(pool.length - 1, Math.max(0, Math.floor((Number.isFinite(r) ? r : 0) * pool.length)));
  return pool[i];
}

/** What this device last showed, and on which day: kept so the next open can show another. */
export interface Shown {
  readonly id: string;
  readonly day: string;
  /** There was more than one photo, so "Next photo" is offered from the first draw (story M6). */
  readonly many?: true;
}

/** The stored record, if it reads as one. */
export function parseShown(text: string | null): Shown | undefined {
  if (text === null) return undefined;
  try {
    const v: unknown = JSON.parse(text);
    if (typeof v !== "object" || v === null) return undefined;
    const id: unknown = Reflect.get(v, "id");
    const day: unknown = Reflect.get(v, "day");
    if (typeof id !== "string" || typeof day !== "string") return undefined;
    return Reflect.get(v, "many") === true ? { id, day, many: true } : { id, day };
  } catch {
    return undefined;
  }
}

/** When the photo changes by itself (M2): at each open, or once a day (Ryan, 2026-12-18). */
export type ChangeWhen = "open" | "day";
export const parseChange = (text: string | null | undefined): ChangeWhen => (text === "day" ? "day" : "open");

/** The photo to show on opening. Once a day, today's stays; otherwise another than the last. */
export function photoOnOpen(
  ids: readonly string[],
  last: Shown | undefined,
  today: string,
  when: ChangeWhen,
  rnd: number
): string | undefined {
  if (when === "day" && last?.day === today && ids.includes(last.id)) return last.id;
  return nextPhoto(ids, last?.id, rnd);
}

// ── the Background dialog's own state (managed position, ADR-1017) ───────────────────────────

/** Story M4: import's question about the style (`styleQuestion` in photobundle.ts). */
export interface StyleAsk {
  readonly there: BackdropStyle;
  readonly here?: BackdropStyle;
}

export interface DialogState {
  /** The photo whose subject is being set, if any. */
  readonly editing?: string;
  /** Import's question about the style, until it's answered or the dialog closes (M4). */
  readonly ask?: StyleAsk;
  /** A photo is being read, resized or fetched; the add controls wait. */
  readonly busy: boolean;
  readonly message?: { readonly text: string; readonly error: boolean };
}

export type DialogAction =
  | { readonly type: "add-started" }
  | { readonly type: "added"; readonly id: string; readonly note?: string }
  | { readonly type: "add-failed"; readonly text: string }
  | { readonly type: "edit"; readonly id: string }
  | { readonly type: "done-editing" }
  | { readonly type: "removed"; readonly id: string }
  | { readonly type: "closed" }
  /** Something to say that changes nothing else, such as a backup made (M4). */
  | { readonly type: "said"; readonly text: string; readonly error: boolean }
  | { readonly type: "imported"; readonly text: string; readonly ask?: StyleAsk }
  | { readonly type: "answered"; readonly text: string };

export const DIALOG_START: DialogState = { busy: false };

export function dialogReduce(s: DialogState, a: DialogAction): DialogState {
  switch (a.type) {
    case "add-started":
      return { busy: true, message: { text: "Adding the photo…", error: false } };
    case "added":
      // A new photo goes straight to choosing its subject.
      return {
        busy: false,
        editing: a.id,
        message: { text: a.note ?? "Added. Tap where the subject is.", error: a.note !== undefined },
      };
    case "add-failed":
      return { busy: false, message: { text: a.text, error: true } };
    case "edit":
      return s.busy ? s : { busy: false, editing: a.id };
    case "done-editing":
      // "Added. Tap where the subject is." is done with once the subject is; a warning stays.
      return { busy: s.busy, ...(s.message?.error === true ? { message: s.message } : {}) };
    case "removed": {
      const keep = s.editing !== undefined && s.editing !== a.id ? { editing: s.editing } : {};
      return { busy: s.busy, ...keep, message: { text: "Removed.", error: false } };
    }
    case "closed":
      return s.busy ? { busy: true } : DIALOG_START;
    case "said":
      return { ...s, message: { text: a.text, error: a.error } };
    case "imported":
      return { busy: false, message: { text: a.text, error: false }, ...(a.ask !== undefined ? { ask: a.ask } : {}) };
    case "answered": {
      const rest: DialogState = { busy: s.busy, message: { text: a.text, error: false } };
      return s.editing !== undefined ? { ...rest, editing: s.editing } : rest;
    }
  }
}
