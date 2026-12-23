/** Small formatting helpers shared by the board (app.ts) and the history
 * view (history.ts). */

import type { CheckinShows } from "../core/checkin";
import { isWebLink } from "../core/checkin";
import type { Credit } from "../core/photosearch";
import { dueDate, leadDays, weekDays } from "../core/cadence";
import { fromDayKey } from "../core/time";
import type { Cadence } from "../core/types";

export { isWebLink };

export const esc = (s: string): string =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ] ?? c
  );

export function fmtMin(total: number): string {
  if (total < 60) return `${String(total)}m`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h)}h${String(m).padStart(2, "0")}`;
}

/** Seconds → `m:ss` clock, for branching-video segment timestamps. */
export function fmtClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${String(Math.floor(s / 60))}:${String(s % 60).padStart(2, "0")}`;
}

/** Only http(s) URLs are safe to place in an href — blocks `javascript:` and
 * other script-bearing schemes from user-supplied check-in links. Kept as the
 * last line of defence for anything that reaches an href regardless. */
export function safeHref(url: string): string {
  return isWebLink(url) ? url : "#";
}

/** Stable category hue assignment: alphabetical order onto the validated
 * slots; categories beyond the palette get the neutral ink. */
export function catColor(
  category: string,
  allCategories: readonly string[]
): string {
  const i = allCategories.indexOf(category);
  return i >= 0 && i < 6 ? `var(--cat-${String(i + 1)})` : "var(--ink-3)";
}

/** An ISO time as the viewer's local clock time, e.g. "7:40 PM". */
export function fmtTimeOfDay(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

/** A check-in's link as text: the address without its scheme, so it reads at a glance. A
 * non-web link (an old entry, or one merged in from another device) is shown inert, struck
 * through, rather than as an anchor that silently goes nowhere. */
function checkinLinkHtml(link: string): string {
  if (!isWebLink(link)) {
    return `<span class="deadlink" title="${esc(link)}">link (not a web address)</span>`;
  }
  const shown = link.replace(/^https?:\/\//i, "").replace(/\/$/, "");
  return `<a class="cilink" href="${esc(safeHref(link))}" target="_blank" rel="noopener noreferrer" title="${esc(link)}"><span class="ciaddr">${esc(shown)}</span> ↗</a>`;
}

/** What a check-in shows, as HTML (story C5): its link, its note, both, or its time or time
 * range when it has neither. */
export function checkinHtml(shows: CheckinShows): string {
  switch (shows.kind) {
    case "link":
      return checkinLinkHtml(shows.link);
    case "note":
      return `<span class="cinote">${esc(shows.note)}</span>`;
    case "both":
      return `<span class="cinote">${esc(shows.note)}</span> ${checkinLinkHtml(shows.link)}`;
    case "time": {
      const from = fmtTimeOfDay(shows.from);
      const to = shows.to !== undefined ? fmtTimeOfDay(shows.to) : from;
      const when = to === from ? from : `${from}–${to}`;
      return `<span class="citime mono" title="a check-in with no link or note">${esc(when)}</span>`;
    }
  }
}

/** A photo's credit (story M3), as StockSnap words it: "Photo by someone on a site", each part
 * linked where it has an address, then its licence. Shown on peek and under search results. */
export function creditHtml(c: Credit): string {
  const a = (href: string | undefined, text: string): string =>
    href !== undefined && isWebLink(href)
      ? `<a href="${esc(safeHref(href))}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>`
      : esc(text);
  const by = c.by !== undefined ? ` by ${a(c.byUrl, c.by)}` : "";
  return `${a(c.pageUrl, c.title ?? "Photo")}${by} on ${a(c.siteUrl, c.site)} · ${a(c.licenceUrl, c.licence)}`;
}

/** Whether an item has its category's name ("Cello" in "Cello"), so a screen says it once (Ryan,
 * 2026-12-18). */
export function sameName(name: string, category: string): boolean {
  return name.trim().toLowerCase() === category.trim().toLowerCase();
}

/** A day key as a short date: "Dec 13". */
export function fmtDay(key: string): string {
  return fromDayKey(key).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/** Story S4 (ADR-0063): an item's how-to, wherever it's shown; "" without one. */
export const howtoHtml = (text: string | undefined): string => (text !== undefined ? `<span class="howto">${esc(text)}</span>` : "");

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

/** Story B6 (ADR-0062): "Sat or Sun", "Mon, Wed and Fri", or "" without days. */
export function daysText(c: Cadence): string {
  const names = weekDays(c).map((d) => DAY_NAMES[d] ?? "");
  const last = names.pop();
  if (last === undefined) return "";
  return names.length === 0 ? last : `${names.join(", ")} ${c.everyDay === true ? "and" : "or"} ${last}`;
}

/** The days of a weekly item, on any form with a cadence. Styles show it only while weekly is chosen. */
export function daysField(c?: Cadence): string {
  const on = c !== undefined ? weekDays(c) : [];
  return `<fieldset class="week-days"><legend>on (weekly)</legend>
            ${[1, 2, 3, 4, 5, 6, 0].map((d) => `<label><input type="checkbox" name="day" value="${String(d)}"${on.includes(d) ? " checked" : ""} /> ${DAY_NAMES[d] ?? ""}</label>`).join("")}
            <label class="which">done on <select name="which"><option value="any">any one of them</option><option value="every"${c?.everyDay === true ? " selected" : ""}>every one of them</option></select></label>
            <small>None is any time in the week. A day that's missed waits for the next.</small>
            <small class="straddle">Sunday ends one week and Monday starts the next, so it shows on both.</small></fieldset>`;
}

/** Story T2 (ADR-0029): the quiet trail after a corrected value, " (was 3h00)", or "". */
export function wasHtml(was: string | undefined): string {
  return was !== undefined ? `<span class="was"> (was ${esc(was)})</span>` : "";
}

/** A cadence in words: "daily · 7:00", "one-off · due Dec 15, on top 3 days ahead". */
export function cadenceLabel(c: Cadence): string {
  const t = c.atTime;
  const time =
    t !== undefined
      ? ` · ${String(t.hour)}:${String(t.minute).padStart(2, "0")}`
      : "";
  const due = dueDate(c);
  const lead = leadDays(c);
  const dueText =
    due === undefined
      ? ""
      : ` · due ${fmtDay(due)}${lead !== undefined ? `, on top ${String(lead)} ${lead === 1 ? "day" : "days"} ahead` : ""}`;
  const days = daysText(c);
  return `${c.kind}${days !== "" ? ` · ${days}` : ""}${time}${dueText}`;
}
