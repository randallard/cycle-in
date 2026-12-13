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
  parseStyle,
  nextPhoto,
  parseShown,
  subjectAt,
} from "../core/backdrop";
import type { BackdropStyle, DialogAction, DialogState, Subject } from "../core/backdrop";
import { dayKey } from "../core/time";
import type { Credit, Example, Hit } from "../core/photosearch";
import { readLink, readPhoto } from "../shell/images";
import { newId } from "../shell/ids";
import type { PhotoStore, StoredPhoto } from "../shell/photos";
import { creditHtml, esc } from "./format";

/**
 * Stories M1 and M2: a photo behind the app (shell). It owns three things outside `#app`, so the
 * app's own renders never touch them: the photo layer, the Background dialog, and peek. The app
 * only calls `open()`, `peek()` and `next()` from its top bar.
 */
export interface Backdrop {
  open(): void;
  peek(): void;
  /** Story M2: show another photo now. */
  next(): void;
  /** Whether this device has a photo yet (story M3). */
  has(): boolean;
  /** Story M3, from the QuickStart: add a photo and show it. Each resolves to undefined once it's
   * added, or to what went wrong, in words for the person. */
  addFile(file: Blob): Promise<string | undefined>;
  addExample(ex: Example, base: string): Promise<string | undefined>;
  addHit(hit: Hit): Promise<string | undefined>;
}

const STYLE_KEY = "cycle-in.backdrop-style";
const STYLE_LABEL: Record<BackdropStyle, string> = {
  frost: "Frosted panels",
  window: "Window",
  none: "None",
};
const STYLE_HINT: Record<BackdropStyle, string> = {
  frost: "the photo fills the screen; panels are frosted glass",
  window: "the photo in a frame: a band across the top on a phone, a column on a computer",
  none: "no photo on this device",
};
const NUDGE = 0.05;
const SHOWN_KEY = "cycle-in.backdrop-shown";
/** How often an open app checks whether the day has changed (story M2). */
const DAY_CHECK_MS = 60_000;

function readStyle(): BackdropStyle {
  try {
    return parseStyle(localStorage.getItem(STYLE_KEY));
  } catch {
    return "frost";
  }
}

export async function startBackdrop(store: PhotoStore): Promise<Backdrop> {
  const html = document.documentElement;
  let photos: StoredPhoto[] = [...(await store.all())];
  let style = readStyle();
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
    try {
      if (id === undefined) localStorage.removeItem(SHOWN_KEY);
      else localStorage.setItem(SHOWN_KEY, JSON.stringify({ id, day: shownDay }));
    } catch {
      /* private mode: it holds until the page closes */
    }
  }
  /** Any photo but the one shown last. */
  function another(): void {
    show(nextPhoto(photos.map((p) => p.id), shown, Math.random()));
  }
  const current = (): StoredPhoto | undefined => photos.find((p) => p.id === shown);
  {
    let last: string | undefined;
    try {
      last = parseShown(localStorage.getItem(SHOWN_KEY))?.id;
    } catch {
      last = undefined;
    }
    show(nextPhoto(photos.map((p) => p.id), last, Math.random()));
  }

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
  layer.innerHTML = `<img class="fill" alt="" /><img class="img" alt="" />`;
  document.body.prepend(layer);
  // Story M3: an example's or a search result's credit, shown on peek. Outside the hidden layer,
  // so its links can be read and followed.
  const credit = document.createElement("p");
  credit.className = "bg-credit";
  document.body.append(credit);
  const fill = layer.querySelector<HTMLImageElement>(".fill");
  const img = layer.querySelector<HTMLImageElement>(".img");

  /** Where the photo sits for the box it's drawn in: the screen, or the window style's frame. */
  function place(): void {
    const p = current();
    if (p === undefined || img === null) return;
    const box = layer.getBoundingClientRect();
    const view = { width: Math.max(1, box.width), height: Math.max(1, box.height) };
    const fit = fitFor(p, view);
    html.dataset.fit = fit;
    const pos = coverPosition(p.subject, p, view);
    img.style.objectPosition = fit === "cover" ? `${pos.x.toFixed(2)}% ${pos.y.toFixed(2)}%` : "";
  }

  function apply(): void {
    const p = current();
    if (p === undefined || style === "none" || img === null || fill === null) {
      delete html.dataset.bg;
      delete html.dataset.bgMany;
      delete html.dataset.fit;
      img?.removeAttribute("src");
      fill?.removeAttribute("src");
      html.classList.remove("peek");
      return;
    }
    const src = srcOf(p);
    if (img.getAttribute("src") !== src) {
      img.src = src;
      fill.src = src;
    }
    html.dataset.bg = style;
    const c = p.credit;
    credit.innerHTML = c === undefined ? "" : creditHtml(c);
    credit.hidden = c === undefined;
    if (photos.length > 1) html.dataset.bgMany = "";
    else delete html.dataset.bgMany;
    // ADR-0032: the photo dimmed (dark theme) or lifted (light) behind see-through panels, just
    // enough for every text colour to hold AA over all of it.
    const f = frostFor(p.tone ?? ANY_TONE);
    html.style.setProperty("--frost-shift-dark", shiftCss(f.dark));
    html.style.setProperty("--frost-shift-light", shiftCss(f.light));
    place();
  }

  window.addEventListener("resize", place);

  // A new day while the app is open brings a new photo (M2). Checked each minute, and on coming
  // back to the tab, since a phone may have slept through the change.
  function checkDay(): void {
    if (dayKey(new Date()) !== shownDay && photos.length > 0) {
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
    // Listen from the next turn, so the tap that opened it doesn't close it.
    setTimeout(() => {
      document.addEventListener("pointerdown", endPeek, true);
      document.addEventListener("keydown", endPeek, true);
    }, 0);
  }

  // ── the Background dialog ─────────────────────────────────────────────────────────────────
  const dialog = document.createElement("dialog");
  dialog.className = "bgd";
  dialog.setAttribute("aria-labelledby", "bgd-title");
  document.body.append(dialog);

  function step(a: DialogAction): void {
    ds = dialogReduce(ds, a);
    render();
  }

  function describe(p: StoredPhoto): string {
    // The time as well as the day: several photos are often added on the same day, and the list's
    // buttons are named by this (seen in Chrome, 2026-12-13).
    const when = new Date(p.addedAt).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      second: "2-digit",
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

  function editor(p: StoredPhoto): string {
    const s = p.subject;
    return `
      <section class="bgd-edit" aria-labelledby="bgd-edit-title">
        <h3 id="bgd-edit-title">Where's the subject?</h3>
        <p class="qs-hint">The photo is cropped around this point, so it stays in view on a phone and on a computer.</p>
        <button type="button" class="bgd-pick" data-bg="pick" data-id="${esc(p.id)}" aria-label="${esc(subjectLabel(s))}">
          <img src="${esc(srcOf(p))}" alt="" />
          <span class="bgd-mark" style="left:${String(s.x * 100)}%; top:${String(s.y * 100)}%"></span>
        </button>
        <p class="qs-actions">
          <button type="button" class="do" data-bg="centre" data-id="${esc(p.id)}">Use the centre</button>
          <button type="button" class="do primary" data-bg="done-editing">Done</button>
        </p>
      </section>`;
  }

  function render(): void {
    const editing = ds.editing !== undefined ? photos.find((p) => p.id === ds.editing) : undefined;
    const list = [...photos]
      .sort((a, b) => (a.addedAt < b.addedAt ? 1 : -1))
      .map((p) => {
        const linkOnly = p.blob === undefined;
        return `
          <li>
            <img src="${esc(srcOf(p))}" alt="" />
            <span class="bgd-what">${esc(describe(p))}${shown === p.id ? " · showing now" : ""}
              ${linkOnly ? `<small>Shown from its link, so it may stop working. To keep it, save it and upload it.</small>` : ""}</span>
            <span class="bgd-acts">
              <button type="button" class="do" data-bg="edit" data-id="${esc(p.id)}" aria-label="Set the subject of the photo ${esc(describe(p))}">Subject…</button>
              <button type="button" class="do" data-bg="remove" data-id="${esc(p.id)}" aria-label="Remove the photo ${esc(describe(p))}">Remove</button>
            </span>
          </li>`;
      })
      .join("");
    const radios = BACKDROP_STYLES.map(
      (s) => `
        <label><input type="radio" name="bg-style" value="${s}"${s === style ? " checked" : ""} />
          <b>${STYLE_LABEL[s]}</b> <small>${STYLE_HINT[s]}</small></label>`
    ).join("");
    const msg = ds.message;
    dialog.innerHTML = `
      <div class="bgd-head">
        <h2 id="bgd-title">Background</h2>
        <form method="dialog"><button class="do" type="submit">Close</button></form>
      </div>
      <p class="qs-hint">A photo of your own behind cycle-in, to keep you going. Photos stay on this device.</p>
      ${editing !== undefined ? editor(editing) : ""}
      <fieldset class="bgd-style">
        <legend>Style on this device</legend>
        ${radios}
      </fieldset>
      <section aria-labelledby="bgd-add-title">
        <h3 id="bgd-add-title">Add a photo</h3>
        <p class="bgd-add">
          <label class="do bgd-upload">Upload a photo…<input type="file" accept="image/*" data-bg="upload" ${ds.busy ? "disabled" : ""} /></label>
        </p>
        <form class="bgd-link" data-bg="link">
          <label>or paste a link to a photo <input type="url" name="url" required placeholder="https://…" ${ds.busy ? "disabled" : ""} /></label>
          <button class="do" type="submit" ${ds.busy ? "disabled" : ""}>Add from link</button>
        </form>
      </section>
      <p class="status${msg?.error === true ? " error" : ""}" role="status">${esc(msg?.text ?? "")}</p>
      ${photos.length > 0 ? `<h3>Your photos</h3><ul class="bgd-list">${list}</ul>` : ""}`;
  }

  type Made = { photo?: StoredPhoto; note?: string; fail?: string };
  /** Add a photo and show it. From the dialog, the dialog follows along and goes on to its
   * subject; from the QuickStart (`quiet`), only the answer comes back. */
  async function add(make: () => Promise<Made>, quiet = false): Promise<string | undefined> {
    const say = (a: DialogAction): void => {
      if (!quiet) step(a);
    };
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
    dialog.querySelector<HTMLElement>('[data-bg="pick"]')?.focus();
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
      case "edit":
        if (id !== undefined) {
          step({ type: "edit", id });
          dialog.querySelector<HTMLElement>('[data-bg="pick"]')?.focus();
        }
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
    if (p === undefined) return;
    const d: Record<string, [number, number]> = {
      ArrowLeft: [-NUDGE, 0],
      ArrowRight: [NUDGE, 0],
      ArrowUp: [0, -NUDGE],
      ArrowDown: [0, NUDGE],
    };
    const move = d[e.key];
    if (move === undefined) return;
    e.preventDefault();
    void setSubject(p.id, { x: p.subject.x + move[0], y: p.subject.y + move[1] });
  });

  dialog.addEventListener("change", (e) => {
    const t = e.target;
    if (!(t instanceof HTMLInputElement)) return;
    if (t.name === "bg-style") {
      style = parseStyle(t.value);
      try {
        localStorage.setItem(STYLE_KEY, style);
      } catch {
        /* private mode: it holds until the page closes */
      }
      apply();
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
    step({ type: "closed" });
  });

  apply();

  return {
    open: () => {
      render();
      if (!dialog.open) dialog.showModal();
    },
    peek,
    next: () => {
      another();
      apply();
    },
    has: () => photos.length > 0,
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
  };
}
