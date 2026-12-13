/** The QuickStart walkthrough's screens (stories O1–O3, ADR-0024). Pure: a step and its answers in,
 * HTML out. Buttons carry `data-action="qs"` and a `data-qs` verb; forms are `data-form="qs"`.
 * The app turns both into `walk` actions. */
import type { Answers, Part, Planned, Walk } from "../core/quickstart";
import { MAX_CATEGORY, MAX_NAME } from "../core/quickstart";
import { esc } from "./format";

const OFTEN: readonly [string, string][] = [
  ["daily", "Every day"],
  ["weekly", "Every week"],
  ["monthly", "Every month"],
  ["one-off", "Just once"],
];

const btn = (verb: string, label: string, primary = false): string =>
  `<button type="button" class="do${primary ? " primary" : ""}" data-action="qs" data-qs="${esc(verb)}">${esc(label)}</button>`;

const hhmm = (t: Part["time"]): string =>
  t === undefined ? "" : `${String(t.hour).padStart(2, "0")}:${String(t.minute).padStart(2, "0")}`;

const fmtSec = (s: number | undefined): string => {
  if (s === undefined) return "";
  const m = Math.floor(s / 60);
  const sec = s - m * 60;
  return `${String(m)}:${String(sec).padStart(2, "0")}`;
};

function oftenChoices(current: string): string {
  return OFTEN.map(([kind, label]) => btn(`often:${kind}`, label, kind === current)).join("");
}

function partRows(a: Answers, rows: number): string {
  const one = !a.inParts;
  const out: string[] = [];
  for (let i = 0; i < rows; i++) {
    const p = a.parts[i];
    const nameVal = one ? (p?.name ?? a.task ?? "") : (p?.name ?? "");
    out.push(`
      <div class="qs-part">
        <label>${one ? "Task" : `Part ${String(i + 1)}`}
          <input type="text" name="part-name-${String(i)}" maxlength="${String(MAX_NAME)}" value="${esc(nameVal)}"
            ${one ? "required" : `placeholder="e.g. ${i === 0 ? "set out a glass of water" : i === 1 ? "drink the glass of water" : "another part"}"`} />
        </label>
        <label>at <input type="time" name="part-time-${String(i)}" value="${esc(hhmm(p?.time))}" /></label>
      </div>`);
  }
  return out.join("");
}

function body(w: Walk, rows: number): string {
  const a = w.answers;
  switch (w.step) {
    case "welcome":
      return `
        <h2>Welcome to cycle-in</h2>
        <p>Want help getting started?</p>
        <p class="qs-actions">${btn("walk", "Walk me through it", true)}${btn("skip", "I'll find my way")}</p>`;
    case "skill":
      return `
        <h2>Got a skill you'd like to build?</h2>
        <form data-form="qs" class="qs-form">
          <label>Skill <input type="text" name="skill" maxlength="${String(MAX_CATEGORY)}" value="${esc(a.skill ?? "")}"
            placeholder="e.g. Cello" autocomplete="off" /></label>
          <p class="qs-actions"><button class="do primary" type="submit">Next</button>${btn("no-skill", "Not right now")}</p>
        </form>`;
    case "skill-often":
      return `
        <h2>How often do you want to come back to ${esc(a.skill ?? "it")}?</h2>
        <p class="qs-actions">${oftenChoices(a.skillOften)}</p>`;
    case "what":
      return `
        <h2>Is there a video or a task you want to keep up with?</h2>
        <p class="qs-actions">${btn("what:task", "A task", a.kind === "task")}${btn("what:video", "A video", a.kind === "video")}${btn("what:none", "Not yet", a.kind === "none")}</p>`;
    case "task":
      return `
        <h2>What's the task?</h2>
        <form data-form="qs" class="qs-form">
          <label>Task <input type="text" name="task" maxlength="${String(MAX_CATEGORY)}" value="${esc(a.task ?? "")}"
            placeholder="e.g. Water glass" autocomplete="off" /></label>
          <p class="qs-actions"><button class="do primary" type="submit">Next</button></p>
        </form>`;
    case "task-often":
      return `
        <h2>How often?</h2>
        <p class="qs-actions">${oftenChoices(a.taskOften)}</p>`;
    case "task-shape":
      return `
        <h2>Does it happen at one time of day, or is it in parts?</h2>
        <p class="qs-actions">${btn("shape:one", "One time", !a.inParts)}${btn("shape:parts", "In parts", a.inParts)}</p>`;
    case "task-parts":
      return `
        <h2>${a.inParts ? "What are the parts, and when?" : "When does it happen?"}</h2>
        <p class="qs-hint">The time is when it shows up as due. Leave it empty for any time that day.${a.inParts ? " A part left blank is skipped." : ""}</p>
        <form data-form="qs" class="qs-form" data-rows="${String(rows)}">
          ${partRows(a, rows)}
          <p class="qs-actions">${a.inParts ? btn("add-part", "Add a part") : ""}<button class="do primary" type="submit">Next</button></p>
        </form>`;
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
    case "done":
    case "closed":
      return "";
  }
}

/** What confirming will add, in words. */
export function planLines(p: Planned): string[] {
  const looped = new Set(p.loops.map((l) => l.itemId));
  return p.items.map((it) => {
    const t = it.cadence.atTime;
    const when = t !== undefined ? ` at ${hhmm(t)}` : "";
    const often = OFTEN.find(([k]) => k === it.cadence.kind)?.[1].toLowerCase() ?? it.cadence.kind;
    return `<b>${esc(it.name)}</b> in ${esc(it.category)}, ${esc(often)}${esc(when)}${looped.has(it.id) ? ", and Start plays your part of the video on a loop" : ""}`;
  });
}

export function quickstartHtml(w: Walk, opts: { rows: number; error: string; planned: Planned }): string {
  let inner: string;
  if (w.step === "review") {
    const lines = planLines(opts.planned);
    inner =
      lines.length === 0
        ? `<h2>Nothing to add yet</h2><p>That's fine. Add something whenever you're ready, or come back to this from QuickStart.</p>
           <p class="qs-actions">${btn("confirm", "Done", true)}</p>`
        : `<h2>Here's what I'll add</h2><ul class="qs-plan">${lines.map((l) => `<li>${l}</li>`).join("")}</ul>
           <p class="qs-actions">${btn("confirm", "Add these", true)}</p>`;
  } else if (w.step === "done") {
    const lines = planLines(opts.planned);
    inner = `
      <h2>${lines.length === 0 ? "All set" : "You're set up"}</h2>
      ${lines.length === 0 ? "" : `<ul class="qs-plan">${lines.map((l) => `<li>${l}</li>`).join("")}</ul>`}
      <p>Each one shows on your list when it's due. <b>Start</b> on an item begins it${opts.planned.loops.length > 0 ? ", and for a video it opens the player on your part, looping" : ""}.</p>
      <p class="qs-hint">cycle-in doesn't send reminders yet, so open it to see what's due.</p>
      <p class="qs-actions">${btn("finish", "Go to my list", true)}</p>`;
  } else {
    inner = body(w, opts.rows);
  }
  const err = opts.error !== "" ? `<p class="status error" role="alert">${esc(opts.error)}</p>` : "";
  const back = w.back.length > 0 && w.step !== "done" ? btn("back", "← Back") : "";
  const close = w.step !== "done" ? btn("close", "Close") : "";
  return `
    <div class="board quickstart">
      <div class="top"><h1>cycle-in</h1><span class="date">QuickStart</span><nav>${back}${close}</nav></div>
      <section class="qs-card" aria-live="polite">${inner}${err}</section>
    </div>`;
}
