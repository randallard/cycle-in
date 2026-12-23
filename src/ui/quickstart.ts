/** The QuickStart walkthrough's screens (stories O1–O3, ADR-0024). Pure: a step and its answers in,
 * HTML out. Buttons carry `data-action="qs"` and a `data-qs` verb; forms are `data-form="qs"`.
 * The app turns both into `walk` actions. */
import type { Answers, Part, Planned, Walk } from "../core/quickstart";
import { MAX_CATEGORY, MAX_NAME } from "../core/quickstart";
import { GENERAL } from "../core/categories";
import type { Hit } from "../core/photosearch";
import { EXAMPLES, MAX_QUERY, isSoft } from "../core/photosearch";
import { backupChoiceHtml } from "./backup";
import { creditHtml, esc, sameName } from "./format";

/** Story M3's photo search, as the shell last left it. */
export interface BgSearch {
  readonly query: string;
  readonly hits: readonly Hit[];
  readonly state: "idle" | "busy" | "done" | "failed";
  readonly error?: string;
}

export const SEARCH_START: BgSearch = { query: "", hits: [], state: "idle" };

export interface QuickOpts {
  readonly rows: number;
  readonly error: string;
  readonly planned: Planned;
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

const OFTEN: readonly [string, string][] = [
  ["daily", "Every day"],
  ["weekly", "Every week"],
  ["monthly", "Every month"],
  ["one-off", "Just once"],
];

const btn = (verb: string, label: string, primary = false): string =>
  `<button type="button" class="do${primary ? " primary" : ""}" data-action="qs" data-qs="${esc(verb)}">${esc(label)}</button>`;

/** UAT #17: the subject step's buttons, under the backdrop's picker. Skip puts it back in the centre. */
export const subjectActions = (): string => `${btn("subject-done", "Done", true)}${btn("skip", "Skip")}`;

const hhmm = (t: Part["time"]): string =>
  t === undefined ? "" : `${String(t.hour).padStart(2, "0")}:${String(t.minute).padStart(2, "0")}`;

const fmtSec = (s: number | undefined): string => {
  if (s === undefined) return "";
  const m = Math.floor(s / 60);
  const sec = s - m * 60;
  return `${String(m)}:${String(sec).padStart(2, "0")}`;
};

/** Story B6: days are one screen more than most people need here. */
const DAYS_LATER = `<p class="qs-hint">Only on certain days, like Saturday or Sunday? Choose Every week, then set the days with <b>Change how often…</b> on its page.</p>`;

function oftenChoices(current: string): string {
  return OFTEN.map(([kind, label]) => btn(`often:${kind}`, label, kind === current)).join("");
}

/** The part rows of whichever is being asked about: the skill's practice or the task. */
interface Doing {
  readonly name: string | undefined;
  readonly inParts: boolean;
  readonly parts: readonly Part[];
}

function partRows(a: Doing, rows: number): string {
  const one = !a.inParts;
  const out: string[] = [];
  for (let i = 0; i < rows; i++) {
    const p = a.parts[i];
    const nameVal = one ? (p?.name ?? a.name ?? "") : (p?.name ?? "");
    out.push(`
      <div class="qs-part">
        <label>${one ? "Name" : `Part ${String(i + 1)}`}
          <input type="text" name="part-name-${String(i)}" maxlength="${String(MAX_NAME)}" value="${esc(nameVal)}"
            ${one ? "required" : `placeholder="e.g. ${i === 0 ? "set out a glass of water" : i === 1 ? "drink the glass of water" : "another part"}"`} />
        </label>
        <label>at <input type="time" name="part-time-${String(i)}" value="${esc(hhmm(p?.time))}" /></label>
      </div>`);
  }
  return out.join("");
}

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

const shapeHtml = (inParts: boolean): string => `
        <h2>Does it happen at one time of day, or is it in parts?</h2>
        <p class="qs-hint">In parts, like a morning and an evening, adds each part on its own.</p>
        <p class="qs-actions">${btn("shape:one", "One time", !inParts)}${btn("shape:parts", "In parts", inParts)}</p>`;

const partsHtml = (d: Doing, rows: number): string => `
        <h2>${d.inParts ? "What are the parts, and when?" : "When does it happen?"}</h2>
        <p class="qs-hint">The time is when it shows up as due. Leave it empty for any time that day.${d.inParts ? " A part left blank is skipped." : ""}</p>
        <form data-form="qs" class="qs-form" data-rows="${String(rows)}">
          ${partRows(d, rows)}
          <p class="qs-actions">${d.inParts ? btn("add-part", "Add a part") : ""}<button class="do primary" type="submit">Next</button></p>
        </form>`;

/** Story O14: what the skill, or the task or video, is part of. A skill just named is offered first
 * for a task (with what it's under), then the categories already in use. */
function partOfHtml(a: Answers, categories: readonly string[], ofSkill: boolean): string {
  const named = ofSkill ? [] : [a.skill, a.skillOf].filter((c) => c !== undefined);
  const offers = [...new Set([...named, ...categories])].filter((c) => c !== GENERAL && !(ofSkill && c === a.skill));
  const chosen = ofSkill ? a.skillOf : a.partOf;
  const picks = offers
    .map(
      (c) =>
        `<button type="button" class="do${c === chosen ? " primary" : ""}" data-action="qs" data-qs="part-of" data-cat="${esc(c)}">${esc(c)}</button>`
    )
    .join("");
  const typed = chosen !== undefined && !offers.includes(chosen) ? chosen : "";
  const what = ofSkill ? (a.skill ?? "it") : a.kind === "video" ? "the video" : (a.task ?? "it");
  return `
        <h2>What's ${esc(what)} part of?</h2>
        <p>${
          ofSkill
            ? `Something bigger, if there is one: Ukulele might be part of Music. The time you spend on ${esc(what)} counts toward both.`
            : "Categories show where your time goes across what matters to you: health, family, musicality, art, education…"
        }</p>
        ${picks !== "" ? `<p class="qs-actions" role="group" aria-label="Categories you have">${picks}</p>` : ""}
        <form data-form="qs" class="qs-form">
          <label>${picks !== "" ? "Or a new one" : "Category"} <input type="text" name="category" maxlength="${String(MAX_CATEGORY)}" value="${esc(typed)}"
            placeholder="e.g. ${ofSkill ? "Music" : "Health"}" autocomplete="off" /></label>
          <p class="qs-actions"><button class="do primary" type="submit">Next</button>${btn("skip", "Skip for now")}</p>
        </form>
        <p class="qs-hint">${
          ofSkill
            ? `Skipped, ${esc(what)} stands on its own. You can put it under something later: tap <b>focus</b> on it.`
            : `Skipped, it goes in ${GENERAL}. You can change its category later on its page.`
        }</p>`;
}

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
  const rows = o.rows;
  const wait = o.adding ? "disabled" : "";
  switch (w.step) {
    case "background":
      return `
        <h2>Welcome to cycle-in</h2>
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
        <p>Something to work on, like staying limber. Skills and tasks can go under it.</p>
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
    case "skill":
      return `
        <h2>Got a skill you'd like to build?</h2>
        <p>You'll add the things you do for it, and cycle-in keeps track of the time you spend on it.</p>
        <form data-form="qs" class="qs-form">
          <label>Skill <input type="text" name="skill" maxlength="${String(MAX_CATEGORY)}" value="${esc(a.skill ?? "")}"
            placeholder="e.g. Cello" autocomplete="off" /></label>
          <p class="qs-actions"><button class="do primary" type="submit">Next</button>${btn("no-skill", "Not right now")}</p>
        </form>`;
    case "skill-of":
      return partOfHtml(a, o.categories ?? [], true);
    case "skill-do":
      return `
        <h2>What do you do to work on ${esc(a.skill ?? "it")}?</h2>
        <p>Something you'll come back to, like practice or scales. You can add more later.</p>
        <form data-form="qs" class="qs-form">
          <label>What you do <input type="text" name="practice" maxlength="${String(MAX_CATEGORY)}" value="${esc(a.practice ?? "")}"
            placeholder="e.g. Practice" autocomplete="off" /></label>
          <p class="qs-actions"><button class="do primary" type="submit">Next</button>${btn("skip", `Just ${a.skill ?? "that"}`)}</p>
        </form>`;
    case "skill-often":
      return `
        <h2>How often do you want to come back to ${esc(a.practice ?? a.skill ?? "it")}?</h2>
        <p class="qs-actions">${oftenChoices(a.skillOften)}</p>${DAYS_LATER}`;
    case "skill-shape":
      return shapeHtml(a.skillInParts);
    case "skill-parts":
      return partsHtml({ name: a.practice, inParts: a.skillInParts, parts: a.skillParts }, rows);
    case "what":
      return `
        <h2>${a.skill !== undefined ? "Anything else you want to keep up with?" : "Is there a video or a task you want to keep up with?"}</h2>
        <p class="qs-actions">${btn("what:task", "A task", a.kind === "task")}${btn("what:video", "A video", a.kind === "video")}${btn("what:none", "Not yet", a.kind === "none")}</p>`;
    case "task":
      return `
        <h2>${a.effort !== undefined ? `What's a first task for ${esc(a.effort)}?` : "What's the task?"}</h2>
        <form data-form="qs" class="qs-form">
          <label>Task <input type="text" name="task" maxlength="${String(MAX_CATEGORY)}" value="${esc(a.task ?? "")}"
            placeholder="${a.effort !== undefined ? "e.g. Morning stretch" : "e.g. Water glass"}" autocomplete="off" /></label>
          <p class="qs-actions"><button class="do primary" type="submit">Next</button>${a.effort !== undefined ? btn("skip", "Not yet") : ""}</p>
        </form>`;
    case "part-of":
      return partOfHtml(a, o.categories ?? [], false);
    case "task-often":
      return `
        <h2>How often?</h2>
        <p class="qs-actions">${oftenChoices(a.taskOften)}</p>${DAYS_LATER}`;
    case "task-shape":
      return shapeHtml(a.inParts);
    case "task-parts":
      return partsHtml({ name: a.task, inParts: a.inParts, parts: a.parts }, rows);
    case "video":
      return `
        <h2>Paste the YouTube link</h2>
        <form data-form="qs" class="qs-form">
          <label>Link <input type="url" name="video" inputmode="url" autocomplete="off"
            value="${a.video !== undefined ? `https://youtu.be/${esc(a.video.id)}` : ""}" placeholder="https://youtu.be/…" /></label>
          <p class="qs-actions"><button class="do primary" type="submit">Next</button></p>
        </form>`;
    case "video-part":
      return `
        <h2>Which part do you want to practise?</h2>
        <p class="qs-hint">Times are minutes:seconds, like 1:30. It plays on a loop.</p>
        <form data-form="qs" class="qs-form">
          <label>From <input type="text" name="start" inputmode="decimal" value="${esc(fmtSec(a.video?.start))}" placeholder="0:00" /></label>
          <label>To <input type="text" name="end" inputmode="decimal" value="${esc(fmtSec(a.video?.end))}" placeholder="end" /></label>
          <p class="qs-actions"><button class="do primary" type="submit">Next</button>${btn("whole", "The whole thing")}</p>
        </form>`;
    case "review":
    case "backup":
    case "done":
    case "closed":
      return "";
  }
}

/** What confirming will add, in words. */
export function planLines(p: Planned): string[] {
  const looped = new Set(p.loops.map((l) => l.itemId));
  // Story O9: the effort, and what goes under it.
  const arranged = p.arrange.map((x) =>
    x.kind === "category-labeled"
      ? `<b>${esc(x.category)}</b>, a new effort`
      : `${esc(x.category)} goes under ${esc(x.parent)}`
  );
  return [...arranged, ...p.items.map((it) => {
    const t = it.cadence.atTime;
    const when = t !== undefined ? ` at ${hhmm(t)}` : "";
    const often = OFTEN.find(([k]) => k === it.cadence.kind)?.[1].toLowerCase() ?? it.cadence.kind;
    return `<b>${esc(it.name)}</b>${sameName(it.name, it.category) ? "" : ` in ${esc(it.category)}${it.subCategory !== undefined ? ` · ${esc(it.subCategory)}` : ""}`}, ${esc(often)}${esc(when)}${looped.has(it.id) ? ", and Start plays your part of the video on a loop" : ""}`;
  })];
}

export function quickstartHtml(w: Walk, opts: QuickOpts): string {
  let inner: string;
  if (w.step === "review") {
    const lines = planLines(opts.planned);
    inner =
      lines.length === 0
        ? `<h2>Nothing to add yet</h2><p>That's fine. Add something whenever you're ready, or come back to this from QuickStart.</p>
           <p class="qs-actions">${btn("confirm", "Done", true)}</p>`
        : `<h2>Here's what I'll add</h2><ul class="qs-plan">${lines.map((l) => `<li>${l}</li>`).join("")}</ul>
           <p class="qs-actions">${btn("confirm", "Add these", true)}</p>`;
  } else if (w.step === "backup") {
    inner = backupChoiceHtml(undefined, opts.base, true);
  } else if (w.step === "done") {
    const lines = planLines(opts.planned);
    inner = `
      <h2>${lines.length === 0 ? "All set" : "You're set up"}</h2>
      ${lines.length === 0 ? "" : `<ul class="qs-plan">${lines.map((l) => `<li>${l}</li>`).join("")}</ul>`}
      <p>Each one shows on your list when it's due. <b>Start</b> on an item begins it${opts.planned.loops.length > 0 ? ", and for a video it opens the player on your part, looping" : ""}.</p>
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

