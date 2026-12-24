// The board's parts that aren't rows (docs/stories.md, the design pass; ADR-0066): the bar at the top, the
// day's balance as a thin bar, your time in full, and choosing how long a Done took. Pure HTML.
import { byTopLevel } from "../core/categories";
import { MAX_DONE_MINUTES, doneChoices } from "../core/donetime";
import { minutesByCategoryTree, type Period } from "../core/rollup";
import type { State } from "../core/types";
import { catColor, esc, fmtMin } from "./format";

/** The periods your time is shown for. */
export const TIME_PERIODS: readonly (readonly [Period, string])[] = [
  ["day", "Today"],
  ["week", "Week"],
  ["month", "Month"],
];

/** Minutes as you'd say them: "none yet", "20 min", "1 h 45 min". */
export function minutesText(m: number): string {
  if (m === 0) return "none yet";
  const [h, rest] = [Math.floor(m / 60), m % 60];
  return h === 0 ? `${String(rest)} min` : `${String(h)} h${rest > 0 ? ` ${String(rest)} min` : ""}`;
}

export interface TopOpts {
  /** Said big, under the bar: the day, or the category's page's way back. */
  readonly heading: string;
  readonly saved: number;
  readonly sharing: boolean;
  readonly offers: number;
}

/** What's used every day is a tap away; the rest is under More. */
export function boardTopHtml(o: TopOpts, dayBar: string): string {
  return `
        <div class="top boardtop">
          <h1><a href="#" data-action="unfocus">cycle-in</a></h1>
          <nav>
            <a class="do" href="#history">History</a>
            <button class="do primary" data-action="open-add" aria-label="Add item…">Add</button>
            <details class="more-menu"><summary class="do">More</summary>
              <div class="more-list">
                ${o.sharing ? `<a href="#sharing">Sharing${o.offers > 0 ? ` (${String(o.offers)} new)` : ""}</a>` : ""}
                ${o.saved > 0 ? `<a href="#saved">Saved posts (${String(o.saved)})</a>` : ""}
                <button data-action="open-quickstart">QuickStart</button>
                <button data-action="whatnext-show">What next?</button>
                <button data-action="open-background">Background…</button>
                <button data-action="peek" class="peek-btn">Peek at the photo</button>
                <button data-action="next-photo" class="next-photo-btn">Next photo</button>
                <button data-action="import-video">Import video…</button>
                <a href="#private">Demo mode</a>
                <button data-action="backup-now">Back up</button>
                <button data-action="import">Import backup…</button>
              </div>
            </details>
            <input id="import-file" type="file" accept=".json,application/json" hidden />
            <input id="video-file" type="file" accept=".json,application/json" hidden />
          </nav>
          ${o.heading}
          ${dayBar}
        </div>
        ${o.offers > 0 ? `<p class="notice"><a href="#sharing">${o.offers === 1 ? "Something is" : `${String(o.offers)} things are`} shared with you</a></p>` : ""}`;
}

type Totals = Record<string, number>;
const totals = (state: State, p: Period, now: Date): Totals => minutesByCategoryTree(state.logEntries, state.categories, p, now);

/** One share per top-level category, with what's under it counted in (UAT finding 29). */
function segments(tops: readonly string[], by: Totals, cats: readonly string[], links = false): string {
  return tops
    .filter((c) => (by[c] ?? 0) > 0)
    .map((c) => `<span class="seg"${links ? ` data-row-href="#focus/${encodeURIComponent(c)}"` : ""} style="flex-grow:${String(by[c] ?? 0)}; background:${catColor(c, cats)}"></span>`)
    .join("");
}

/** The day so far as a thin bar, which leads to your time in full. */
export function dayBarHtml(state: State, cats: readonly string[], now: Date): string {
  if (cats.length === 0) return "";
  const day = totals(state, "day", now);
  const tops = byTopLevel(state.categories, cats).map((g) => g.top).sort((a, b) => (day[b] ?? 0) - (day[a] ?? 0));
  const some = tops.filter((c) => (day[c] ?? 0) > 0);
  const says = some.length === 0 ? "nothing logged yet" : some.map((c) => `${c} ${minutesText(day[c] ?? 0)}`).join(", ");
  return `<button class="daybar" data-action="show-time" aria-label="Your time today: ${esc(says)}. Show it in full."><span class="bar">${segments(tops, day, cats)}</span></button>`;
}

/** Your time by category, most first, for today, the week or the month. Each opens the category's page. */
export function yourTimeHtml(state: State, cats: readonly string[], period: Period, now: Date): string {
  if (cats.length === 0) return "";
  const by = totals(state, period, now);
  const groups = byTopLevel(state.categories, cats).sort((a, b) => (by[b.top] ?? 0) - (by[a.top] ?? 0));
  const line = (c: string, depth: number): string => `
            <a class="leg" href="#focus/${encodeURIComponent(c)}"${depth > 0 ? ` style="margin-left:${String(depth * 1.2)}rem"` : ""}>
              <span class="dot" style="background:${catColor(c, cats)}"></span><span class="cat">${esc(c)}</span><span class="delta">${minutesText(by[c] ?? 0)}</span></a>`;
  return `
      <section class="balance yourtime" aria-labelledby="your-time">
        <div class="head"><h2 id="your-time" tabindex="-1">Your time</h2>
          <div class="picks periods" role="group" aria-label="For">${TIME_PERIODS.map(([p, text]) => `<button class="do${p === period ? " primary" : ""}" data-action="time-period" data-period="${p}" aria-pressed="${String(p === period)}">${text}</button>`).join("")}</div></div>
        <div class="bar">${segments(groups.map((g) => g.top), by, cats, true)}</div>
        <div class="legend">${groups.map((g) => `<div class="leggroup">${line(g.top, 0)}${g.under.map((u) => line(u.category, u.depth)).join("")}</div>`).join("")}</div>
      </section>`;
}

/** How long a Done took, chosen after it (ADR-0066). `since`: the minutes since its Start, if it had one. */
export function doneTimeHtml(name: string, since: number | undefined, other: boolean): string {
  if (other)
    return `
        <form class="done-time" data-form="done-other" aria-label="How long ${esc(name)} took">
          <label>minutes <input type="number" name="minutes" min="1" max="${String(MAX_DONE_MINUTES)}" step="1" inputmode="numeric" required /></label>
          <button class="do primary" type="submit">Save</button>
        </form>`;
  const button = (minutes: number, text: string): string => `<button class="do" data-action="done-with" data-minutes="${String(minutes)}">${text}</button>`;
  const buttons = doneChoices(since).map((c) => {
    switch (c.kind) {
      case "since-start":
        return button(c.minutes, `since Start · ${fmtMin(c.minutes)}`);
      case "amount":
        return button(c.minutes, fmtMin(c.minutes));
      case "none":
        return button(0, "no time");
      case "other":
        return `<button class="do" data-action="done-other">other…</button>`;
    }
  });
  return `<div class="done-time" role="group" aria-label="How long ${esc(name)} took">${buttons.join("")}</div>`;
}
