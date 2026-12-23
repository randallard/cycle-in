/** The QuickStart walkthrough's screens (Epic O; ADR-0024, ADR-0064). Pure: a step and its answers in,
 * HTML out. Buttons carry `data-action="qs"` and a `data-qs` verb; forms are `data-form="qs"`.
 * The app turns both into `walk` actions. */
import type { Answers, Walk } from "../core/quickstart";
import { MAX_CATEGORY, MAX_NAME } from "../core/quickstart";
import type { Hit } from "../core/photosearch";
import { EXAMPLES, MAX_QUERY, isSoft } from "../core/photosearch";
import { backupChoiceHtml } from "./backup";
import { creditHtml, esc } from "./format";
import { entryPreview, howOftenHtml, partOfHtml } from "./itemform";

/** Story M3's photo search, as the shell last left it. */
export interface BgSearch {
  readonly query: string;
  readonly hits: readonly Hit[];
  readonly state: "idle" | "busy" | "done" | "failed";
  readonly error?: string;
}

export const SEARCH_START: BgSearch = { query: "", hits: [], state: "idle" };

export interface QuickOpts {
  readonly error: string;
  /** Where the app is served from (Vite's BASE_URL), for the example photos. */
  readonly base: string;
  readonly search: BgSearch;
  /** A background is being added; its choices wait. */
  readonly adding: boolean;
  /** UAT #17: the subject picker for the photo just added, from the backdrop. */
  readonly subject?: string | undefined;
  /** Story O7: what the walkthrough's backup did, for its last screen. */
  readonly backupNote?: string | undefined;
  /** Story O8: the What next? card, for the last screen. */
  readonly whatNext?: string;
  /** Story W15: nothing is here yet, so a backup from somewhere else can be brought in. */
  readonly canImport?: boolean;
  /** Story O9: categories already in use, to put under a new effort. */
  readonly categories?: readonly string[];
}

const btn = (verb: string, label: string, primary = false): string =>
  `<button type="button" class="do${primary ? " primary" : ""}" data-action="qs" data-qs="${esc(verb)}">${esc(label)}</button>`;

/** UAT #17: the subject step's buttons, under the backdrop's picker. Skip puts it back in the centre. */
export const subjectActions = (): string => `${btn("subject-done", "Done", true)}${btn("skip", "Skip")}`;

const fmtSec = (s: number | undefined): string => {
  if (s === undefined) return "";
  const m = Math.floor(s / 60);
  const sec = s - m * 60;
  return `${String(m)}:${String(sec).padStart(2, "0")}`;
};

function searchResults(search: BgSearch, adding: boolean): string {
  switch (search.state) {
    case "idle":
      return "";
    case "busy":
      return `<p class="qs-hint" role="status">Searching…</p>`;
    case "failed":
      return `<p class="status error" role="alert">${esc(search.error ?? "The search didn't work. Try again in a minute.")}</p>`;
    case "done":
      if (search.hits.length === 0) return `<p class="qs-hint" role="status">No photos found for that. Try other words.</p>`;
      return `
        <p class="qs-hint" role="status">${String(search.hits.length)} photos. Ones marked “soft” are small and may look blurry on a big screen.</p>
        <ul class="qs-photos">${search.hits
          .map(
            (h, i) => `
          <li><button type="button" class="qs-photo" data-action="qs" data-qs="hit:${String(i)}" ${adding ? "disabled" : ""}
              aria-label="Use ${esc(h.credit.title ?? "this photo")}${h.credit.by !== undefined ? ` by ${esc(h.credit.by)}` : ""}${isSoft(h) ? " (soft on a big screen)" : ""}">
              <img src="${esc(h.thumbnail)}" alt="" loading="lazy" referrerpolicy="no-referrer" /></button>
            <small>${creditHtml(h.credit)}${isSoft(h) ? ` · <b>soft</b>` : ""}</small></li>`
          )
          .join("")}</ul>`;
  }
}

/** Offered to someone with no categories yet, as places most things fit. */
const IDEAS = ["Home", "Health", "Family", "Music"];

/** The entry so far, under each question, so it's plain what the answer becomes. */
const soFar = (a: Answers, cats: readonly string[], upTo: "name" | "often" | "part-of"): string =>
  `<div class="preview" aria-live="polite">${entryPreview(a.name ?? "", a.effort ?? (upTo === "part-of" ? (a.partOf ?? "General") : undefined), upTo === "name" ? undefined : a.cadence, cats)}</div>`;

/** Story W15: for someone who already uses cycle-in, on another device or at another address. Both
 * files can be chosen at once. */
const importHtml = (o: QuickOpts): string =>
  o.canImport === true
    ? `
        <p class="qs-import">Already use cycle-in? Bring it here: choose your backup file, and your photos file too if you have one.
          <label class="do qs-upload">Import my backup<input type="file" accept=".json,application/json" multiple data-qs-import /></label></p>`
    : "";

function body(w: Walk, o: QuickOpts): string {
  const a = w.answers;
  const wait = o.adding ? "disabled" : "";
  switch (w.step) {
    case "background":
      return `
        <h2>Welcome to cycle-in</h2>
        <p>It keeps up with the things you do, and shows what's due.</p>
        ${KEPT_LINE}
        <p>Let's pick a fun background: something that moves you, keeps you going, or just puts you in a good mood.</p>
        ${a.background !== undefined ? `<p class="qs-hint">You've picked one. Pick another, or go on.</p>` : ""}
        <p class="qs-actions qs-even">
          <label class="do qs-upload">Upload your own<input type="file" accept="image/*" data-qs-upload ${wait} /></label>
          ${btn("bg:example", "Pick an example")}${btn("bg:search", "Search for one")}${btn("skip", a.background !== undefined ? "Go on" : "Skip")}
        </p>
        ${o.adding ? `<p class="qs-hint" role="status">Adding the photo…</p>` : ""}
        ${importHtml(o)}`;
    case "bg-examples":
      return `
        <h2>Pick an example</h2>
        <p class="qs-hint">Free photos anyone may use. Add your own any time from Background… on the top bar.</p>
        ${o.adding ? `<p class="qs-hint" role="status">Adding the photo…</p>` : ""}
        <ul class="qs-photos">${EXAMPLES.map(
          (ex) => `
          <li><button type="button" class="qs-photo" data-action="qs" data-qs="example:${esc(ex.key)}" ${wait}>
            <img src="${esc(o.base)}backgrounds/thumbs/${esc(ex.key)}.jpg" alt="${esc(ex.alt)}" loading="lazy" /></button></li>`
        ).join("")}</ul>`;
    case "bg-search":
      return `
        <h2>Search for a photo</h2>
        <p class="qs-hint">Searches Openverse for photos free for anyone to use (CC0 and public domain).</p>
        <form data-form="qs" class="qs-form qs-search" role="search">
          <label>Search for <input type="search" name="q" maxlength="${String(MAX_QUERY)}" value="${esc(o.search.query)}"
            placeholder="e.g. sunrise, puppy, lake" autocomplete="off" /></label>
          <p class="qs-actions"><button class="do primary" type="submit" ${o.search.state === "busy" ? "disabled" : ""}>Search</button></p>
        </form>
        ${o.adding ? `<p class="qs-hint" role="status">Adding the photo…</p>` : searchResults(o.search, o.adding)}`;
    case "bg-subject":
      return `
        <h2>Your background</h2>
        ${o.subject ?? `<p>The photo is in. Go on whenever you're ready.</p><p class="qs-actions">${subjectActions()}</p>`}`;
    case "welcome":
      // After the background step, which already said welcome, it goes straight to the question.
      return w.back.length > 0
        ? `
        <h2>Want help getting started?</h2>
        ${KEPT_LINE}
        <p class="qs-actions">${btn("walk", "Walk me through it", true)}${btn("quick-starts", "Show me the quick starts")}${btn("skip", "I'll find my way")}</p>${importHtml(o)}`
        : `
        <h2>Welcome to cycle-in</h2>
        ${KEPT_LINE}
        <p>Want help getting started?</p>
        <p class="qs-actions">${btn("walk", "Walk me through it", true)}${btn("quick-starts", "Show me the quick starts")}${btn("skip", "I'll find my way")}</p>${importHtml(o)}`;
    case "effort":
      return `
        <h2>Is there an effort you'd like to start?</h2>
        <p>Something bigger to work on, like staying limber. What you do for it goes under it.</p>
        <form data-form="qs" class="qs-form">
          <label>Effort <input type="text" name="effort" maxlength="${String(MAX_CATEGORY)}" value="${esc(a.effort ?? "")}"
            placeholder="e.g. Staying limber" autocomplete="off" /></label>
          <p class="qs-actions"><button class="do primary" type="submit">Next</button></p>
        </form>`;
    case "effort-under": {
      const cats = (o.categories ?? []).filter((c) => c !== a.effort);
      const boxes = cats
        .map(
          (c) =>
            `<label class="qs-check"><input type="checkbox" name="under" value="${esc(c)}"${a.under.includes(c) ? " checked" : ""} /> ${esc(c)}</label>`
        )
        .join("");
      return `
        <h2>Anything you already do that belongs under ${esc(a.effort ?? "it")}?</h2>
        <form data-form="qs" class="qs-form">
          ${cats.length > 0 ? `<fieldset class="qs-under"><legend>Put under ${esc(a.effort ?? "it")}</legend>${boxes}</fieldset>` : `<p>Nothing yet: what you add next goes under it.</p>`}
          <p class="qs-actions"><button class="do primary" type="submit">Next</button></p>
        </form>`;
    }
    case "thing": {
      const [asks, like] =
        a.effort !== undefined
          ? [a.added.length > 0 ? `What else do you do for ${esc(a.effort)}?` : `What's one thing to do for ${esc(a.effort)}?`, "Something you'll come back to, like a morning stretch."]
          : [a.added.length > 0 ? "What else do you want to keep up with?" : "What's one thing you want to keep up with?", "Something you do, like practice cello, feed the dog or water the plants."];
      return `
        <h2 id="qs-asks">${asks}</h2>
        <p>${like}</p>
        <form data-form="qs" class="itemform">
          <input type="text" name="name" maxlength="${String(MAX_NAME)}" value="${a.video === undefined ? esc(a.name ?? "") : ""}" aria-labelledby="qs-asks" autocomplete="off" />
          ${soFar(a, o.categories ?? [], "name")}
          <p class="form-actions"><button class="do primary" type="submit">Next: how often</button>${a.effort !== undefined && a.added.length === 0 ? btn("skip", "Not yet") : ""}</p>
          <p><button type="button" class="linklike" data-action="qs" data-qs="is-video">It's a YouTube video</button></p>
        </form>`;
    }
    case "often":
      return `
        <h2>How often?</h2>
        <form data-form="qs" class="itemform">
          ${howOftenHtml(a.cadence)}
          ${soFar(a, o.categories ?? [], "often")}
          <p class="form-error" role="alert"></p>
          <p class="form-actions"><button class="do primary" type="submit">${a.effort !== undefined ? "Add it" : "Next: what it's part of"}</button></p>
        </form>`;
    case "part-of":
      return `
        <h2>What's it part of?</h2>
        <form data-form="qs" class="itemform">
          ${partOfHtml(o.categories ?? [], a.partOf ?? "", IDEAS)}
          ${soFar(a, o.categories ?? [], "part-of")}
          <div class="shared-slot"></div>
          <p class="form-actions"><button class="do primary" type="submit">Add it</button></p>
        </form>`;
    case "added":
      return `
        <h2>${a.added.length === 0 ? `${esc(a.effort ?? "It")} is started` : "It's on your list"}</h2>
        ${addedHtml(a, o.categories ?? [])}
        <p>${a.added.length === 0 ? "Add something to do for it whenever you're ready." : "cycle-in shows each one when it's due."}</p>
        <p class="qs-actions">${btn("enough", "That's all for now", true)}${btn("another", "Add another")}</p>`;
    case "video":
      return `
        <h2>Which YouTube video?</h2>
        <form data-form="qs" class="itemform">
          <label>Its link <input type="text" name="video" inputmode="url" autocomplete="off"
            value="${a.video !== undefined ? `https://youtu.be/${esc(a.video.id)}` : ""}" placeholder="https://youtu.be/…" /></label>
          <label>What will you call it? <input type="text" name="name" maxlength="${String(MAX_NAME)}" value="${esc(a.name ?? "")}" autocomplete="off" placeholder="e.g. Bach prelude, slowly" /></label>
          <p class="form-actions"><button class="do primary" type="submit">Next: which part</button></p>
        </form>`;
    case "video-part":
      return `
        <h2>Which part do you want to practice?</h2>
        <p class="qs-hint">Times are minutes:seconds, like 1:30. It plays on a loop.</p>
        <form data-form="qs" class="qs-form">
          <label>From <input type="text" name="start" inputmode="decimal" value="${esc(fmtSec(a.video?.start))}" placeholder="0:00" /></label>
          <label>To <input type="text" name="end" inputmode="decimal" value="${esc(fmtSec(a.video?.end))}" placeholder="end" /></label>
          <p class="qs-actions"><button class="do primary" type="submit">Next</button>${btn("whole", "The whole thing")}</p>
        </form>`;
    case "backup":
    case "done":
    case "closed":
      return "";
  }
}

/** What's been added, as it is on the list. */
function addedHtml(a: Answers, cats: readonly string[]): string {
  const effort = a.effort !== undefined ? `<p><b>${esc(a.effort)}</b> is a new effort${a.under.length > 0 ? `, with ${esc(a.under.join(", "))} under it` : ""}.</p>` : "";
  return `${effort}<div class="entries">${a.added.map((t) => entryPreview(t.name, t.category, t.cadence, cats, "")).join("")}</div>`;
}

export function quickstartHtml(w: Walk, opts: QuickOpts): string {
  let inner: string;
  if (w.step === "backup") {
    inner = backupChoiceHtml(undefined, opts.base, true);
  } else if (w.step === "done") {
    const a = w.answers;
    const any = a.added.length > 0 || a.effortAdded;
    inner = `
      <h2>${any ? "You're set up" : "All set"}</h2>
      ${any ? addedHtml(a, opts.categories ?? []) : ""}
      <p>Each one shows on your list when it's due. <b>Start</b> on an item begins it${a.added.some((t) => t.video !== undefined) ? ", and for a video it opens the player on your part, looping" : ""}.</p>
      ${opts.backupNote !== undefined ? `<p class="qs-backed">${esc(opts.backupNote)}</p>` : ""}
      <p class="qs-hint">cycle-in doesn't send reminders yet, so open it to see what's due.</p>
      <p class="qs-actions">${btn("finish", "Go to my list", true)}</p>
      ${opts.whatNext ?? ""}`;
  } else {
    inner = body(w, opts);
  }
  const err = opts.error !== "" ? `<p class="status error" role="alert">${esc(opts.error)}</p>` : "";
  // Story O7: on the backup step the items are written; Not now is the way on, not Back or Close.
  const ending = w.step === "done" || w.step === "backup";
  const back = w.back.length > 0 && !ending ? btn("back", "← Back") : "";
  const close = !ending ? btn("close", "Close") : "";
  return `
    <div class="board quickstart">
      <div class="top"><h1>cycle-in</h1><span class="date">QuickStart</span><nav>${back}${close}</nav></div>
      <section class="qs-card" aria-live="polite">${inner}${err}</section>
    </div>`;
}
/** Story O15: said wherever cycle-in welcomes someone, with the page that says it in full. */
const KEPT_LINE = `<p class="qs-hint">Everything you add stays in this browser, on this device, and in the backups you make. <a href="#kept">Where your things are kept</a></p>`;

