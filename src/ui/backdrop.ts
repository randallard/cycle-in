import {
  BACKDROP_STYLES,
  CENTRE,
  DIALOG_START,
  classifyLink,
  clampSubject,
  coverPosition,
  dialogReduce,
  fitFor,
  frostFor,
  shiftCss,
  ANY_TONE,
  parseChange,
  parseStyle,
  photoOnOpen,
  nextPhoto,
  parseShown,
  subjectAt,
} from "../core/backdrop";
import type { PhotosBackup } from "../core/moved";
import type { BackdropStyle, ChangeWhen, DialogAction, DialogState, Subject } from "../core/backdrop";
import { IMAGE_SIDE } from "../core/post";
import type { PhotoRecord, PostPhotoRecord } from "../core/photobundle";
import {
  EMAIL_SAFE_BYTES,
  MAX_PHOTOS,
  mergePhotos,
  parsePhotos,
  photosChanged,
  photosFingerprint,
  serializePhotos,
  styleQuestion,
} from "../core/photobundle";
import { dayKey } from "../core/time";
import type { Credit, Example, Hit } from "../core/photosearch";
import { base64ToBlob, blobToBase64, readLink, readPhoto } from "../shell/images";
import { newId } from "../shell/ids";
import type { PhotoStore, StoredPhoto } from "../shell/photos";
import { creditHtml, esc } from "./format";

/**
 * Stories M1 and M2: a photo behind the app (shell). It owns three things outside `#app`, so the
 * app's own renders never touch them: the photo layer, the Background dialog, and peek. The app
 * only calls `open()`, `peek()` and `next()` from its top bar.
 */
/** Story W10 (ADR-0051): saved posts' photos, which the app keeps and the photos backup carries. */
export interface PostPhotoSource {
  /** Those of saved posts that are on this device. */
  ids(): readonly string[];
  get(id: string): Promise<Blob | undefined>;
  /** Whether one from a file is new here, and its post not published or deleted since. */
  wants(id: string): boolean;
  add(id: string, blob: Blob): Promise<void>;
  /** Some were added: show them. */
  added(): void;
  /** Story W15: whether the photos are all in a backup may have changed. */
  backupChanged(): void;
}

export interface Backdrop {
  usePostPhotos(source: PostPhotoSource): void;
  /** `toPhotos` starts at the photos already here, not at adding one. */
  open(toPhotos?: boolean): void;
  /** Story J2: how many photos there are, and how many are private. */
  photoCount(): { all: number; private: number };
  peek(): void;
  /** Story M2: show another photo now. */
  next(): void;
  /** Whether this device has a photo yet (story M3). */
  has(): boolean;
  /** Story W15: whether this device's photos, saved posts' too, are all in a backup. */
  photosBackup(): PhotosBackup;
  /** Story M3, from the QuickStart: add a photo and show it. Each resolves to undefined once it's
   * added, or to what went wrong, in words for the person. */
  addFile(file: Blob): Promise<string | undefined>;
  addExample(ex: Example, base: string): Promise<string | undefined>;
  addHit(hit: Hit): Promise<string | undefined>;
  /** Story M4: import a photos file (from the board's Import button); the dialog opens to say how
   * it went, and to ask about the style. */
  importPhotos(text: string): void;
  /** UAT #17, from the QuickStart: where the photo just added is centred, with these buttons under
   * it; undefined once there's no such photo. The picker's taps and keys come back through
   * `pickSubject` and `nudgeSubject`. */
  subjectHtml(actions: string): string | undefined;
  pickSubject(at: Subject): Promise<void>;
  nudgeSubject(key: string): Promise<void>;
}

/** How far a pull past the top or bottom of the page goes before it peeks, in CSS pixels. */
const PULL_PEEK_PX = 70;
const STYLE_KEY = "cycle-in.backdrop-style";
const STYLE_LABEL: Record<BackdropStyle, string> = {
  frost: "Frosted panels",
  window: "Window",
  none: "None",
};
const STYLE_HINT: Record<BackdropStyle, string> = {
  frost: "The photo fills the screen, and the panels are frosted glass over it.",
  window: "The photo sits in a frame: a band across the top on a phone, a column on a computer.",
  none: "No photo on this device.",
};
const NUDGE = 0.05;
/** The shape of a photo in the dialog's list, as `.bgd-list img` in style.css. */
const THUMB = { width: 3, height: 2 };
const SHOWN_KEY = "cycle-in.backdrop-shown";
/** This device's choices: when the photo changes by itself, and "off" when it shouldn't fade in. */
const CHANGE_KEY = "cycle-in.backdrop-change";
const FADE_KEY = "cycle-in.backdrop-fade";
const CHANGE_LABEL: Record<ChangeWhen, string> = {
  open: "Each time I open cycle-in",
  day: "Once a day",
};
/** Story M6: how long a photo takes to fade in. */
const FADE_MS = 500;
/** How often an open app checks whether the day has changed (story M2). */
const DAY_CHECK_MS = 60_000;

/** Story M4: the photos' fingerprint at their last backup (`photosFingerprint`). */
const BACKED_UP_KEY = "cycle-in.photos-backed-up";

const read = (key: string): string | undefined => {
  try {
    return localStorage.getItem(key) ?? undefined;
  } catch {
    return undefined;
  }
};
const write = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* private mode: it holds until the page closes */
  }
};

const mb = (bytes: number): string => `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
const plural = (n: number, one: string, many: string): string => `${String(n)} ${n === 1 ? one : many}`;

function readStyle(): BackdropStyle {
  try {
    return parseStyle(localStorage.getItem(STYLE_KEY));
  } catch {
    return "frost";
  }
}

/** Story M6: returns at once, so the board never waits for the photos; they load behind it. */
export function startBackdrop(opening: Promise<PhotoStore>, demo = false): Backdrop {
  const html = document.documentElement;
  const store: PhotoStore = {
    all: async () => (await opening).all(),
    put: async (p) => (await opening).put(p),
    remove: async (id) => (await opening).remove(id),
  };
  let photos: StoredPhoto[] = [];
  /** Story J2 (ADR-0080): the photos that may show. In demo mode, not the private ones. */
  const showable = (): StoredPhoto[] => (demo ? photos.filter((p) => p.private !== true) : photos);
  let loaded = false;
  let style = readStyle();
  /** Whether this device has ever chosen a style (M4's question offers all three if not). */
  let styleChosen = read(STYLE_KEY) !== undefined;
  let change = parseChange(read(CHANGE_KEY));
  let fade = read(FADE_KEY) !== "off";
  let backedUp = read(BACKED_UP_KEY);
  let ds: DialogState = DIALOG_START;
  const urls = new Map<string, string>();

  // Story M2: which photo shows is managed position, held here and in localStorage (so the next
  // open can show another), never derived from the photos. It changes on open, when the day
  // changes, on "Next photo", and when a photo is added (the new one) or the shown one removed.
  let shown: string | undefined;
  let shownDay = "";
  function show(id: string | undefined, now = new Date()): void {
    shown = id;
    shownDay = dayKey(now);
  }
  /** Record what's showing, for the next open. Never before the photos are read: until then, what
   * the last open recorded is all there is to go on. */
  function remember(): void {
    if (!loaded) return;
    try {
      if (shown === undefined) localStorage.removeItem(SHOWN_KEY);
      else localStorage.setItem(SHOWN_KEY, JSON.stringify({ id: shown, day: shownDay, ...(showable().length > 1 ? { many: true } : {}) }));
    } catch {
      /* private mode: it holds until the page closes */
    }
  }
  /** Any photo but the one shown last. */
  function another(): void {
    show(nextPhoto(showable().map((p) => p.id), shown, Math.random()));
  }
  const current = (): StoredPhoto | undefined => showable().find((p) => p.id === shown);
  const last = parseShown(read(SHOWN_KEY) ?? null);

  const srcOf = (p: StoredPhoto): string => {
    if (p.blob === undefined) return p.link ?? "";
    let u = urls.get(p.id);
    if (u === undefined) {
      u = URL.createObjectURL(p.blob);
      urls.set(p.id, u);
    }
    return u;
  };

  // ── the photo layer ────────────────────────────────────────────────────────────────────────
  const layer = document.createElement("div");
  layer.id = "bg";
  layer.setAttribute("aria-hidden", "true");
  document.body.prepend(layer);
  // Story M3: an example's or a search result's credit, shown on peek. Outside the hidden layer,
  // so its links can be read and followed.
  const credit = document.createElement("p");
  credit.className = "bg-credit";
  document.body.append(credit);
  // Story M6: each photo is a slide of its own, added once it's decoded and faded in over the one
  // before it, so a change never shows a gap. `wanted` is the one on its way, or showing.
  let slide: { el: HTMLElement; img: HTMLImageElement; src: string } | undefined;
  let wanted: string | undefined;

  /** Where the photo sits for the box it's drawn in: the screen, or the window style's frame. */
  function place(): void {
    const p = current();
    if (p === undefined || slide === undefined || slide.src !== srcOf(p)) return;
    const box = layer.getBoundingClientRect();
    const view = { width: Math.max(1, box.width), height: Math.max(1, box.height) };
    const fit = fitFor(p, view);
    slide.el.dataset.fit = fit;
    const pos = coverPosition(p.subject, p, view);
    slide.img.style.objectPosition = fit === "cover" ? `${pos.x.toFixed(2)}% ${pos.y.toFixed(2)}%` : "";
  }

  /** What goes with the photo showing: its credit, its frost and its place. */
  function dress(p: StoredPhoto): void {
    const c = p.credit;
    credit.innerHTML = c === undefined ? "" : creditHtml(c);
    credit.hidden = c === undefined;
    // ADR-0032: the photo dimmed (dark theme) or lifted (light) behind see-through panels, just
    // enough for every text colour to hold AA over all of it.
    const f = frostFor(p.tone ?? ANY_TONE);
    html.style.setProperty("--frost-shift-dark", shiftCss(f.dark));
    html.style.setProperty("--frost-shift-light", shiftCss(f.light));
    place();
  }

  async function bringIn(src: string): Promise<void> {
    const el = document.createElement("div");
    el.className = "slide";
    const fill = document.createElement("img");
    fill.className = "fill";
    const img = document.createElement("img");
    img.className = "img";
    for (const i of [fill, img]) {
      i.alt = "";
      i.src = src;
    }
    el.append(fill, img);
    try {
      await img.decode();
    } catch {
      /* a link that no longer works: the ground shows, as it would with no photo */
    }
    const p = current();
    if (wanted !== src || p === undefined) return; // another was asked for meanwhile
    const before = [...layer.children];
    layer.append(el);
    slide = { el, img, src };
    dress(p);
    const still = !fade || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    await el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: still ? 0 : FADE_MS, easing: "ease-out" }).finished;
    for (const b of before) b.remove();
  }

  function apply(): void {
    remember();
    const p = current();
    if (p === undefined || style === "none") {
      delete html.dataset.bg;
      delete html.dataset.bgMany;
      wanted = undefined;
      slide = undefined;
      layer.replaceChildren();
      html.classList.remove("peek");
      return;
    }
    html.dataset.bg = style;
    if (showable().length > 1) html.dataset.bgMany = "";
    else delete html.dataset.bgMany;
    const src = srcOf(p);
    if (slide?.src === src) {
      wanted = src;
      dress(p);
    } else if (wanted !== src) {
      wanted = src;
      void bringIn(src);
    }
  }

  // Story M6: a photo is on its way, so the board is laid out for one from its first draw, and
  // nothing moves when it arrives. Until then the panels are over the plain ground.
  if (last !== undefined && style !== "none") {
    html.dataset.bg = style;
    if (last.many === true) html.dataset.bgMany = "";
    html.style.setProperty("--frost-shift-dark", "brightness(1)");
    html.style.setProperty("--frost-shift-light", "brightness(1)");
  }

  window.addEventListener("resize", place);

  // A new day while the app is open brings a new photo (M2). Checked each minute, and on coming
  // back to the tab, since a phone may have slept through the change.
  function checkDay(): void {
    if (dayKey(new Date()) !== shownDay && showable().length > 0) {
      another();
      apply();
      if (dialog.open) render();
    }
  }
  setInterval(checkDay, DAY_CHECK_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") checkDay();
  });

  // ── peek: the app steps aside until the next tap or key ───────────────────────────────────
  function endPeek(e: Event): void {
    // The credit's links stay usable while peeking: a tap on them, or Tab to reach them, doesn't end it.
    if (e.target instanceof Element && e.target.closest(".bg-credit") !== null) return;
    if (e instanceof KeyboardEvent && (e.key === "Tab" || e.key === "Shift")) return;
    html.classList.remove("peek");
    document.removeEventListener("pointerdown", endPeek, true);
    document.removeEventListener("keydown", endPeek, true);
  }
  function peek(): void {
    if (html.dataset.bg === undefined) return;
    html.classList.add("peek");
    // At once, so a tap straight after isn't missed on a busy page. What opened it can't end it: its own
    // pointerdown or keydown has already gone by.
    document.addEventListener("pointerdown", endPeek, true);
    document.addEventListener("keydown", endPeek, true);
  }

  // Pulling past either end of the page peeks too (Ryan's phone run, 2026-12-17): down when it's
  // already at the top, up when it's already at the bottom. One finger, at least PULL_PEEK_PX.
  // Listeners are passive, so scrolling is never held up.
  const atTop = (): boolean => window.scrollY <= 0;
  const atBottom = (): boolean => window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 1;
  let pull: { from: number; top: boolean; bottom: boolean } | undefined;
  document.addEventListener(
    "touchstart",
    (e) => {
      const t = e.touches[0];
      const ready = t !== undefined && e.touches.length === 1 && !dialog.open && html.dataset.bg !== undefined && !html.classList.contains("peek");
      pull = ready && (atTop() || atBottom()) ? { from: t.clientY, top: atTop(), bottom: atBottom() } : undefined;
    },
    { passive: true }
  );
  document.addEventListener(
    "touchmove",
    (e) => {
      const t = e.touches[0];
      if (pull === undefined || t === undefined) return;
      const moved = t.clientY - pull.from;
      if ((pull.top && atTop() && moved >= PULL_PEEK_PX) || (pull.bottom && atBottom() && -moved >= PULL_PEEK_PX)) {
        pull = undefined;
        peek();
      }
    },
    { passive: true }
  );
  document.addEventListener(
    "touchend",
    () => {
      pull = undefined;
    },
    { passive: true }
  );

  // ── the Background dialog ─────────────────────────────────────────────────────────────────
  const dialog = document.createElement("dialog");
  dialog.className = "bgd";
  dialog.setAttribute("aria-labelledby", "bgd-title");
  document.body.append(dialog);

  function step(a: DialogAction): void {
    ds = dialogReduce(ds, a);
    render();
  }

  /** A photo in words. The buttons are named by it in full, with the year and seconds, since several
   * photos are often added on the same day (seen in Chrome, 2026-12-13); what's shown under the photo
   * (`short`) leaves those out (design pass, 2026-12-23). */
  function describe(p: StoredPhoto, short = false): string {
    const when = new Date(p.addedAt).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      ...(short ? {} : { year: "numeric", second: "2-digit" }),
      hour: "numeric",
      minute: "2-digit",
    });
    const c = p.credit;
    if (c !== undefined) return `${c.title ?? "A photo"}${c.by !== undefined ? ` by ${c.by}` : ""}, from ${c.site}, ${when}`;
    if (p.link === undefined) return `Uploaded ${when}`;
    let host = p.link;
    try {
      host = new URL(p.link).hostname;
    } catch {
      /* keep the link as written */
    }
    return `From ${host}, ${when}`;
  }

  function subjectLabel(s: Subject): string {
    return `Where the subject is: ${String(Math.round(s.x * 100))}% across, ${String(Math.round(s.y * 100))}% down. Tap the photo there, or use the arrow keys.`;
  }

  function editor(p: StoredPhoto, actions = `
          <button type="button" class="do" data-bg="centre" data-id="${esc(p.id)}">Use the centre</button>
          <button type="button" class="do primary" data-bg="done-editing">Done</button>`): string {
    const s = p.subject;
    return `
      <section class="bgd-edit" aria-labelledby="bgd-edit-title">
        <h3 id="bgd-edit-title">Where's the subject?</h3>
        <p class="qs-hint">The photo is cropped around this point, so it stays in view on a phone and on a computer.</p>
        <button type="button" class="bgd-pick" data-bg="pick" data-id="${esc(p.id)}" aria-label="${esc(subjectLabel(s))}">
          <img src="${esc(srcOf(p))}" alt="" />
          <span class="bgd-mark" style="left:${String(s.x * 100)}%; top:${String(s.y * 100)}%"></span>
        </button>
        <p class="qs-actions">${actions}
        </p>
      </section>`;
  }

  let ofPosts: PostPhotoSource | undefined;
  const fingerprint = (): string => photosFingerprint(photos, ofPosts?.ids() ?? []);
  const changed = (): boolean => photosChanged(fingerprint(), backedUp);

  function askHtml(): string {
    const q = ds.ask;
    if (q === undefined) return "";
    const there = STYLE_LABEL[q.there].toLowerCase();
    const answer = (s: BackdropStyle, label: string): string =>
      `<button type="button" class="do" data-bg="answer" data-style="${s}">${esc(label)}</button>`;
    if (q.here !== undefined) {
      const here = STYLE_LABEL[q.here].toLowerCase();
      return `<section class="bgd-ask" aria-labelledby="bgd-ask-title">
        <p id="bgd-ask-title">Your other device shows photos as ${esc(there)}; this one uses ${esc(here)}.</p>
        <p class="bgd-add">${answer(q.here, `Keep ${here}`)}${answer(q.there, `Switch to ${there}`)}</p></section>`;
    }
    return `<section class="bgd-ask" aria-labelledby="bgd-ask-title">
      <p id="bgd-ask-title">Your other device shows photos as ${esc(there)}. How should this one show them?</p>
      <p class="bgd-add">${BACKDROP_STYLES.map((s) => answer(s, STYLE_LABEL[s])).join("")}</p></section>`;
  }

  function setStyle(s: BackdropStyle): void {
    style = s;
    styleChosen = true;
    write(STYLE_KEY, style);
    apply();
  }

  async function exportPhotos(): Promise<void> {
    const postIds = ofPosts?.ids() ?? [];
    if (photos.length === 0 && postIds.length === 0) return;
    // What this file will hold, taken now: more may be added while it's written.
    const holds = fingerprint();
    const records: PhotoRecord[] = [];
    for (const p of [...photos].sort((a, b) => (a.addedAt < b.addedAt ? -1 : 1))) {
      records.push({
        id: p.id,
        addedAt: p.addedAt,
        width: p.width,
        height: p.height,
        subject: p.subject,
        ...(p.link !== undefined ? { link: p.link } : {}),
        ...(p.credit !== undefined ? { credit: p.credit } : {}),
        ...(p.blob !== undefined ? { jpeg: await blobToBase64(p.blob) } : {}),
        ...(p.private === true ? { private: true as const } : {}),
      });
    }
    const postRecords: PostPhotoRecord[] = [];
    for (const id of postIds) {
      const blob = await ofPosts?.get(id);
      if (blob !== undefined) postRecords.push({ id, jpeg: await blobToBase64(blob) });
    }
    const now = new Date();
    const file = new Blob([serializePhotos(records, style, now.toISOString(), postRecords)], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cycle-in-photos-${dayKey(now)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    backedUp = holds;
    write(BACKED_UP_KEY, backedUp);
    ofPosts?.backupChanged();
    const big = file.size > EMAIL_SAFE_BYTES ? " That's more than some email services take (20 MB), so save it to a folder you sync instead." : "";
    step({
      type: "said",
      text: `Backed up ${[
        ...(records.length > 0 || postRecords.length === 0 ? [plural(records.length, "photo", "photos")] : []),
        ...(postRecords.length > 0 ? [`${plural(postRecords.length, "photo", "photos")} from saved posts`] : []),
      ].join(" and ")} in one file (${mb(file.size)}). Import it on another device to bring them across.${big}`,
      error: false,
    });
  }

  async function importPhotos(raw: string): Promise<void> {
    step({ type: "add-started" });
    let file;
    try {
      await ready;
      file = parsePhotos(raw);
    } catch (e) {
      step({ type: "add-failed", text: e instanceof Error ? e.message : "That file couldn't be read." });
      return;
    }
    const m = mergePhotos(
      photos.map((p) => p.id),
      file.photos
    );
    let unreadable = file.skipped;
    let got = 0;
    for (const r of m.add) {
      let p: StoredPhoto;
      try {
        const base = { id: r.id, addedAt: r.addedAt || new Date().toISOString(), subject: r.subject, ...(r.credit !== undefined ? { credit: r.credit } : {}), ...(r.private === true ? { private: true as const } : {}) };
        if (r.jpeg !== undefined) {
          const pic = await readPhoto(base64ToBlob(r.jpeg));
          p = { ...base, blob: pic.blob, width: pic.width, height: pic.height, tone: pic.tone, ...(r.link !== undefined ? { link: r.link } : {}) };
        } else if (r.link !== undefined) {
          p = { ...base, link: r.link, width: r.width, height: r.height };
        } else {
          unreadable++;
          continue;
        }
      } catch {
        unreadable++;
        continue;
      }
      await store.put(p);
      photos = [...photos, p];
      got++;
    }
    let gotPosts = 0;
    for (const r of file.postPhotos) {
      if (ofPosts?.wants(r.id) !== true) continue;
      try {
        // Redrawn again, so nothing hidden in a file from elsewhere can reach a post (story W3).
        await ofPosts.add(r.id, (await readPhoto(base64ToBlob(r.jpeg), IMAGE_SIDE)).blob);
        gotPosts++;
      } catch {
        unreadable++;
      }
    }
    if (gotPosts > 0) ofPosts?.added();
    // Everything here came from this file, just as it is there: that's backed up already.
    const inFile = photosFingerprint(file.photos.filter((r) => photos.some((p) => p.id === r.id)), ofPosts?.ids().filter((id) => file.postPhotos.some((r) => r.id === id)));
    if (inFile === fingerprint()) {
      backedUp = inFile;
      write(BACKED_UP_KEY, inFile);
    }
    if (shown === undefined || !showable().some((p) => p.id === shown)) another();
    apply();
    const parts = [
      got > 0 ? `Added ${plural(got, "photo", "photos")}.` : gotPosts > 0 ? "" : "No new photos.",
      gotPosts > 0 ? `Added ${plural(gotPosts, "photo", "photos")} for saved posts.` : "",
      m.already > 0 ? `${plural(m.already, "was", "were")} already here.` : "",
      m.over > 0 ? `${plural(m.over, "didn't", "didn't")} fit: a device holds at most ${String(MAX_PHOTOS)}.` : "",
      unreadable > 0 ? `${plural(unreadable, "couldn't", "couldn't")} be read.` : "",
    ].filter((x) => x !== "");
    const ask = styleQuestion(file.style, styleChosen ? style : undefined);
    step({ type: "imported", text: parts.join(" "), ...(ask !== undefined ? { ask } : {}) });
  }

  function render(): void {
    const editing = ds.editing !== undefined ? photos.find((p) => p.id === ds.editing) : undefined;
    const mine = showable();
    const list = [...mine]
      .sort((a, b) => (a.addedAt < b.addedAt ? 1 : -1))
      .map((p) => {
        const linkOnly = p.blob === undefined;
        // Cropped around its subject, as it is behind the app.
        const at = coverPosition(p.subject, p, THUMB);
        return `
          <li${shown === p.id ? ` class="shown"` : ""}>
            <img src="${esc(srcOf(p))}" alt="" style="object-position:${at.x.toFixed(2)}% ${at.y.toFixed(2)}%" />
            <span class="bgd-what">${shown === p.id ? `<b>Showing now</b>` : ""}<span>${esc(describe(p, true))}</span>
              ${linkOnly ? `<small>Shown from its link, so it may stop working. To keep it, save it and upload it.</small>` : ""}</span>
            ${demo ? "" : `<label class="mark"><input type="checkbox" data-bg="private" data-id="${esc(p.id)}"${p.private === true ? " checked" : ""} aria-label="Private: the photo ${esc(describe(p))}" /><span class="name">Private</span></label>`}
            <span class="bgd-acts">
              <button type="button" class="do" data-bg="edit" data-id="${esc(p.id)}" aria-label="Set the subject of the photo ${esc(describe(p))}">Subject…</button>
              <button type="button" class="do" data-bg="remove" data-id="${esc(p.id)}" aria-label="Remove the photo ${esc(describe(p))}">Remove</button>
            </span>
          </li>`;
      })
      .join("");
    // Ryan's design pass (2026-12-23): photos first, then how this device shows them, then backing up.
    const pickOf = (name: string, value: string, text: string, on: boolean): string =>
      `<label class="pick"><input type="radio" name="${name}" value="${value}"${on ? " checked" : ""} /><span>${esc(text)}</span></label>`;
    const styles = BACKDROP_STYLES.map((s) => pickOf("bg-style", s, STYLE_LABEL[s], s === style)).join("");
    const styleSays = BACKDROP_STYLES.map((s) => `<p class="says says-${s}">${esc(STYLE_HINT[s])}</p>`).join("");
    const changes = (["open", "day"] as const).map((c) => pickOf("bg-change", c, CHANGE_LABEL[c], c === change)).join("");
    const msg = ds.message;
    dialog.innerHTML = `
      <div class="bgd-head">
        <h2 id="bgd-title">Background</h2>
        <form method="dialog"><button class="do" type="submit">Close</button></form>
      </div>
      <p class="qs-hint">A photo of your own behind cycle-in, to keep you going. Photos stay on this device.</p>
      ${editing !== undefined ? editor(editing) : ""}
      <section aria-labelledby="bgd-add-title">
        <h3 id="bgd-add-title">Add a photo</h3>
        <p class="bgd-add">
          <label class="do primary bgd-upload">Upload a photo…<input type="file" accept="image/*" data-bg="upload" ${ds.busy ? "disabled" : ""} /></label>
        </p>
        <form class="bgd-link" data-bg="link">
          <label>or paste a link to a photo <input type="url" name="url" required placeholder="https://…" ${ds.busy ? "disabled" : ""} /></label>
          <button class="do" type="submit" ${ds.busy ? "disabled" : ""}>Add from link</button>
        </form>
      </section>
      <p class="status${msg?.error === true ? " error" : ""}" role="status">${esc(msg?.text ?? "")}</p>
      ${mine.length > 0 ? `<h3 class="bgd-photos">Your photos <small>(${String(mine.length)} of ${String(MAX_PHOTOS)})</small></h3>${demo ? "" : `<p class="qs-hint">Private photos don't show in <a href="#private" data-bg="to-demo">demo mode</a>.</p>`}<ul class="bgd-list">${list}</ul>` : ""}
      ${askHtml()}
      <section aria-labelledby="bgd-device-title" class="bgd-device">
        <h3 id="bgd-device-title">On this device</h3>
        <fieldset class="bgd-style">
          <legend>Style</legend>
          <div class="picks">${styles}</div>
          ${styleSays}
        </fieldset>
        <fieldset class="bgd-style">
          <legend>A new photo</legend>
          <div class="picks">${changes}</div>
          <label class="bgd-fade"><input type="checkbox" name="bg-fade"${fade ? " checked" : ""} /> Fade photos in</label>
        </fieldset>
      </section>
      <section aria-labelledby="bgd-backup-title" class="bgd-backup">
        <h3 id="bgd-backup-title">Back up and move</h3>
        ${changed() ? `<p class="bgd-changed"><b>Your photos changed. Back them up?</b></p>` : ""}
        <p class="qs-hint">Your photos, and those of posts you've saved, go in a file of their own, apart from your other backups. Import it on another device to bring them across.</p>
        <p class="bgd-add">
          <button type="button" class="do" data-bg="export" ${(photos.length === 0 && (ofPosts?.ids().length ?? 0) === 0) || ds.busy ? "disabled" : ""}>Back up photos</button>
          <label class="do bgd-upload">Import photos…<input type="file" accept=".json,application/json" data-bg="import" ${ds.busy ? "disabled" : ""} /></label>
        </p>
      </section>`;
  }

  type Made = { photo?: StoredPhoto; note?: string; fail?: string };
  /** UAT #17: the photo added last, whose subject the QuickStart asks about. */
  let justAdded: string | undefined;
  const added = (): StoredPhoto | undefined => photos.find((p) => p.id === justAdded);
  /** Add a photo and show it. From the dialog, the dialog follows along and goes on to its
   * subject; from the QuickStart (`quiet`), only the answer comes back. */
  async function add(make: () => Promise<Made>, quiet = false): Promise<string | undefined> {
    const say = (a: DialogAction): void => {
      if (!quiet) step(a);
    };
    // Before they're read there's nothing to count or add to. If they can't be, `put` below says so.
    await ready.catch(() => undefined);
    if (photos.length >= MAX_PHOTOS) {
      const text = `You have ${String(MAX_PHOTOS)} photos. Remove one to add another.`;
      say({ type: "add-failed", text });
      return text;
    }
    say({ type: "add-started" });
    try {
      const r = await make();
      if (r.photo === undefined) {
        const text = r.fail ?? "That photo couldn't be added.";
        say({ type: "add-failed", text });
        return text;
      }
      await store.put(r.photo);
      photos = [...photos, r.photo];
      justAdded = r.photo.id;
      show(r.photo.id); // the photo just added is the one to see
      apply();
      say({ type: "added", id: r.photo.id, ...(r.note !== undefined ? { note: r.note } : {}) });
      if (!quiet) dialog.querySelector<HTMLElement>('[data-bg="pick"]')?.focus();
      return undefined;
    } catch (e) {
      const text = e instanceof Error ? e.message : "That photo couldn't be added.";
      say({ type: "add-failed", text });
      return text;
    }
  }

  const fresh = (subject: Subject = CENTRE, credit?: Credit): Pick<StoredPhoto, "id" | "addedAt" | "subject" | "credit"> => ({
    id: newId(),
    addedAt: new Date().toISOString(),
    subject,
    ...(credit !== undefined ? { credit } : {}),
  });

  /** A photo from a link: a copy when its site shares one, else shown from the link. */
  async function fromLink(url: string, subject: Subject = CENTRE, credit?: Credit): Promise<Made> {
    const r = await readLink(url);
    switch (r.kind) {
      case "copied":
        return { photo: { ...fresh(subject, credit), link: url, blob: r.photo.blob, width: r.photo.width, height: r.photo.height, tone: r.photo.tone } };
      case "link-only":
        return {
          photo: { ...fresh(subject, credit), link: url, width: r.width, height: r.height },
          note: "Added, but its site won't let cycle-in keep a copy, so it shows from the link and may stop working. To keep it, save it and upload it. Tap where the subject is.",
        };
      case "page":
        return { fail: "That link opens a web page, not a photo. Open the photo on its own and copy that link, or save it and upload it." };
      case "failed":
        return { fail: r.why };
    }
  }

  async function fromFile(file: Blob, subject: Subject = CENTRE, credit?: Credit): Promise<Made> {
    const r = await readPhoto(file);
    return { photo: { ...fresh(subject, credit), blob: r.blob, width: r.width, height: r.height, tone: r.tone } };
  }

  async function setSubject(id: string, s: Subject): Promise<void> {
    const p = photos.find((x) => x.id === id);
    if (p === undefined) return;
    const next: StoredPhoto = { ...p, subject: clampSubject(s) };
    photos = photos.map((x) => (x.id === id ? next : x));
    await store.put(next);
    apply();
    render();
    if (dialog.open) dialog.querySelector<HTMLElement>('[data-bg="pick"]')?.focus();
  }

  /** Story J2: keep a photo out of demo mode, or let it back in. */
  async function togglePrivate(id: string): Promise<void> {
    const p = photos.find((x) => x.id === id);
    if (p === undefined) return;
    const { private: was, ...rest } = p;
    const next: StoredPhoto = was === true ? rest : { ...rest, private: true };
    await store.put(next);
    photos = photos.map((x) => (x.id === id ? next : x));
    render();
    ofPosts?.backupChanged();
    dialog.querySelector<HTMLElement>(`[data-bg="private"][data-id="${CSS.escape(id)}"]`)?.focus();
  }

  /** The arrow keys' nudge to a subject, or undefined for any other key. */
  function nudged(s: Subject, key: string): Subject | undefined {
    const d: Record<string, [number, number]> = {
      ArrowLeft: [-NUDGE, 0],
      ArrowRight: [NUDGE, 0],
      ArrowUp: [0, -NUDGE],
      ArrowDown: [0, NUDGE],
    };
    const move = d[key];
    return move === undefined ? undefined : { x: s.x + move[0], y: s.y + move[1] };
  }

  dialog.addEventListener("click", (e) => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    const el = t.closest<HTMLElement>("[data-bg]");
    const id = el?.dataset.id;
    switch (el?.dataset.bg) {
      case "pick": {
        const pic = el.querySelector("img");
        if (pic === null || id === undefined || !(e instanceof MouseEvent) || e.detail === 0) return;
        const r = pic.getBoundingClientRect();
        void setSubject(id, subjectAt(e.clientX - r.left, e.clientY - r.top, r));
        return;
      }
      case "centre":
        if (id !== undefined) void setSubject(id, CENTRE);
        return;
      case "done-editing":
        step({ type: "done-editing" });
        return;
      case "export":
        void exportPhotos();
        return;
      case "answer": {
        const chosen = BACKDROP_STYLES.find((x) => x === el.dataset.style);
        if (chosen !== undefined) {
          setStyle(chosen);
          step({ type: "answered", text: `This device shows photos as ${STYLE_LABEL[chosen].toLowerCase()}.` });
        }
        return;
      }
      case "edit":
        if (id !== undefined) {
          step({ type: "edit", id });
          dialog.querySelector<HTMLElement>('[data-bg="pick"]')?.focus();
        }
        return;
      case "private":
        if (id !== undefined) void togglePrivate(id);
        return;
      case "to-demo":
        dialog.close();
        return;
      case "remove":
        if (id !== undefined) {
          void store.remove(id).then(() => {
            photos = photos.filter((p) => p.id !== id);
            if (shown === id) another();
            const u = urls.get(id);
            if (u !== undefined) URL.revokeObjectURL(u);
            urls.delete(id);
            apply();
            step({ type: "removed", id });
          });
        }
        return;
      case undefined:
      default:
        return;
    }
  });

  dialog.addEventListener("keydown", (e) => {
    const t = e.target;
    if (!(t instanceof HTMLElement) || t.dataset.bg !== "pick" || t.dataset.id === undefined) return;
    const p = photos.find((x) => x.id === t.dataset.id);
    const to = p !== undefined ? nudged(p.subject, e.key) : undefined;
    if (p === undefined || to === undefined) return;
    e.preventDefault();
    void setSubject(p.id, to);
  });

  dialog.addEventListener("change", (e) => {
    const t = e.target;
    if (!(t instanceof HTMLInputElement)) return;
    if (t.name === "bg-style") {
      setStyle(parseStyle(t.value));
      return;
    }
    if (t.name === "bg-change") {
      change = parseChange(t.value);
      write(CHANGE_KEY, change);
      return;
    }
    if (t.name === "bg-fade") {
      fade = t.checked;
      write(FADE_KEY, fade ? "on" : "off");
      return;
    }
    if (t.dataset.bg === "import") {
      const file = t.files?.[0];
      t.value = "";
      if (file !== undefined) void file.text().then(importPhotos);
      return;
    }
    if (t.dataset.bg === "upload") {
      const file = t.files?.[0];
      if (file === undefined) return;
      void add(() => fromFile(file));
    }
  });

  dialog.addEventListener("submit", (e) => {
    const f = e.target;
    if (!(f instanceof HTMLFormElement) || f.dataset.bg !== "link") return;
    e.preventDefault();
    const text = new FormData(f).get("url");
    const k = classifyLink(typeof text === "string" ? text : "");
    if (k.kind === "invalid") {
      step({ type: "add-failed", text: "That isn't a web address. It should start with https://" });
      return;
    }
    if (k.kind === "page") {
      step({
        type: "add-failed",
        text: `A ${k.host} link opens a page about the photo, not the photo itself, and that page won't share it. Save the photo from the app, then upload it here.`,
      });
      return;
    }
    void add(() => fromLink(k.url));
  });

  dialog.addEventListener("close", () => {
    // It can come late, once the dialog is open again; then it would wipe what's being said.
    if (!dialog.open) step({ type: "closed" });
  });

  function openDialog(): void {
    if (!dialog.open) ds = dialogReduce(ds, { type: "closed" });
    render();
    if (!dialog.open) dialog.showModal();
  }

  const ready: Promise<void> = store.all().then((all) => {
    photos = [...all];
    loaded = true;
    show(photoOnOpen(showable().map((p) => p.id), last, dayKey(new Date()), change, Math.random()));
    apply();
    if (dialog.open) render();
    ofPosts?.backupChanged();
  });
  ready.catch(() => {
    // The photos can't be read: the board carries on without one.
    apply();
  });

  return {
    usePostPhotos: (source) => {
      ofPosts = source;
    },
    open: (toPhotos) => {
      openDialog();
      if (toPhotos === true) dialog.querySelector(".bgd-photos")?.scrollIntoView({ block: "start" });
    },
    photoCount: () => ({ all: photos.length, private: photos.filter((p) => p.private === true).length }),
    peek,
    next: () => {
      if (!loaded) return;
      another();
      apply();
    },
    photosBackup: () =>
      !loaded ? "loading" : photos.length === 0 && (ofPosts?.ids().length ?? 0) === 0 ? "none" : changed() ? "due" : "done",
    has: () => (loaded ? photos.length > 0 : last !== undefined),
    addFile: (file) => add(() => fromFile(file), true),
    addExample: (ex, base) =>
      add(async () => {
        let res: Response;
        try {
          res = await fetch(`${base}backgrounds/${ex.key}.jpg`);
        } catch {
          return { fail: "The example couldn't be loaded. Check the connection and try again." };
        }
        if (!res.ok) return { fail: "The example couldn't be loaded. Check the connection and try again." };
        return fromFile(await res.blob(), ex.subject, ex.credit);
      }, true),
    addHit: (hit) => add(() => fromLink(hit.url, CENTRE, hit.credit), true),
    subjectHtml: (actions) => {
      const p = added();
      return p !== undefined ? editor(p, actions) : undefined;
    },
    pickSubject: async (at) => {
      const p = added();
      if (p !== undefined) await setSubject(p.id, at);
    },
    nudgeSubject: async (key) => {
      const p = added();
      const to = p !== undefined ? nudged(p.subject, key) : undefined;
      if (p !== undefined && to !== undefined) await setSubject(p.id, to);
    },
    importPhotos: (text) => {
      openDialog();
      void importPhotos(text);
    },
  };
}
