// Adding an item, and changing how often: plain questions, only what applies, and the entry as it will
// look. The parts are here once, so Add item, Change how often and the video form can't drift apart.
import { MAX_LEAD_DAYS, dueDate, leadDays, weekDays } from "../core/cadence";
import { GENERAL } from "../core/categories";
import { DEFAULT_CONFIG } from "../core/config";
import { MAX_CATEGORY } from "../core/quickstart";
import type { Cadence } from "../core/types";
import { catColor, esc, oftenText } from "./format";

const KINDS: readonly (readonly [Cadence["kind"], string])[] = [
  ["daily", "Daily"],
  ["weekly", "Weekly"],
  ["monthly", "Monthly"],
  ["one-off", "Once"],
];
const DAYS: readonly (readonly [number, string, string])[] = [
  [1, "Mo", "Monday"],
  [2, "Tu", "Tuesday"],
  [3, "We", "Wednesday"],
  [4, "Th", "Thursday"],
  [5, "Fr", "Friday"],
  [6, "Sa", "Saturday"],
  [0, "Su", "Sunday"],
];
/** How many categories are offered to tap; any other is typed. */
const MAX_CHIPS = 8;

const pick = (type: "radio" | "checkbox", name: string, value: string, text: string, on: boolean, says?: string): string =>
  `<label class="pick"><input type="${type}" name="${name}" value="${esc(value)}"${on ? " checked" : ""}${says !== undefined ? ` aria-label="${esc(says)}"` : ""} /><span>${esc(text)}</span></label>`;

/** How often, and what goes with it: days for weekly, a day it's due for once. `due`: whether to ask that. */
export function howOftenHtml(c: Cadence = { kind: "daily" }, due = true): string {
  const on = weekDays(c);
  const t = c.atTime;
  const time = t !== undefined ? `${String(t.hour).padStart(2, "0")}:${String(t.minute).padStart(2, "0")}` : "";
  return `
          <fieldset class="how-often"><legend>How often?</legend>
            <div class="picks kinds">${KINDS.map(([k, text]) => pick("radio", "kind", k, text, k === c.kind)).join("")}</div>
            <fieldset class="week-days"><legend>On certain days? <small>Leave blank for any day.</small></legend>
              <div class="picks days">${DAYS.map(([d, short, long]) => pick("checkbox", "day", String(d), short, on.includes(d), long)).join("")}</div>
              <div class="picks which">${pick("radio", "which", "any", "Any one of them", c.everyDay !== true)}${pick("radio", "which", "every", "Every one of them", c.everyDay === true)}</div>
              <small class="straddle">Sunday ends one week and Monday starts the next, so it shows on both.</small>
            </fieldset>
            ${
              due
                ? `<div class="once"><label>By a certain day? <input type="date" name="due" value="${esc(dueDate(c) ?? "")}" /></label>
              <label class="lead">Put it on top this many days before <input type="number" name="lead" min="0" max="${String(MAX_LEAD_DAYS)}" step="1" inputmode="numeric" placeholder="${String(DEFAULT_CONFIG.dueSoonDays)}" value="${String(leadDays(c) ?? "")}" /></label></div>`
                : ""
            }
            <label class="at-time">At a certain time? <input type="time" name="time" value="${time}" /></label>
          </fieldset>`;
}

/** What it's part of: the categories in use to tap, `chosen` first, or another typed in. With few in use,
 * `ideas` are offered too. `intro`: the line under the question ("" for none); the item's page leaves it
 * out when moving an item. */
export function partOfHtml(
  cats: readonly string[],
  chosen: string,
  ideas: readonly string[] = [],
  intro = `cycle-in adds up the time you give each category. Leave it, and it goes in ${GENERAL}.`
): string {
  // The ideas make up the numbers till there are a few of one's own.
  const own = [...new Set([...(chosen !== "" ? [chosen] : []), ...cats])];
  const offered = [...new Set([...own, ...(own.length < 4 ? ideas : [])])].slice(0, MAX_CHIPS);
  const typed = `<input type="text" name="category" list="cats" maxlength="${String(MAX_CATEGORY)}" autocomplete="off" aria-label="Category" placeholder="e.g. Home, Health or Music" />
            <datalist id="cats">${cats.map((c) => `<option value="${esc(c)}"></option>`).join("")}</datalist>`;
  return `
          <fieldset class="part-of"><legend>What's it part of?</legend>
            ${intro !== "" ? `<p>${intro}</p>` : ""}
            ${
              offered.length > 0
                ? `<div class="picks">${offered.map((c) => pick("radio", "cat", c, c, c === chosen)).join("")}${pick("radio", "cat", "", "Something else", false)}</div>
            <div class="other">${typed}</div>`
                : typed
            }
          </fieldset>`;
}

/** The entry as it will be on the list; what isn't said yet is left open. */
export function entryPreview(name: string, category: string | undefined, cadence: Cadence | undefined, cats: readonly string[], says = "On your list"): string {
  const known = category === undefined || cats.includes(category) ? cats : [...cats, category].sort();
  const open = (text: string): string => `<span class="open">${text}</span>`;
  return `<div class="entry" style="--c:${category !== undefined ? catColor(category, known) : "var(--ink-3)"}">${says !== "" ? `<span class="entry-says">${says}</span>` : ""}
            <b>${category !== undefined ? esc(category) : open("what it's part of")}</b><span class="entry-name">${name !== "" ? esc(name) : open("what it is")}</span><span class="entry-often">${cadence !== undefined ? esc(oftenText(cadence)) : open("how often")}</span></div>`;
}

export function addItemHtml(cats: readonly string[], chosen: string): string {
  return `
      <section class="balance itemcard" aria-labelledby="add-title">
        <h2 id="add-title">Add something to keep up with</h2>
        <form class="itemform" data-form="add">
          <label class="what">What is it? <input type="text" name="name" required maxlength="120" autocomplete="off" placeholder="e.g. Water the plants" /></label>
          ${howOftenHtml()}
          ${partOfHtml(cats, chosen)}
          <details class="more-fields"><summary>More</summary>
            <label>A group within the category <input type="text" name="subCategory" maxlength="60" autocomplete="off" placeholder="e.g. Scales, within Cello" /></label></details>
          <div class="preview" aria-live="polite">${entryPreview("", chosen !== "" ? chosen : GENERAL, { kind: "daily" }, cats)}</div>
          <div class="shared-slot"></div>
          <p class="form-error" role="alert"></p>
          <p class="form-actions"><button class="do primary" type="submit">Add it</button><button class="do" type="button" data-action="close-forms">Cancel</button></p>
        </form>
      </section>`;
}

/** Change how often, for an item already there. */
export function changeOftenHtml(itemId: string, c: Cadence): string {
  return `
        <form class="itemform" data-form="cadence" data-item="${esc(itemId)}">
          ${howOftenHtml(c)}
          <p class="often-now" aria-live="polite">${esc(oftenText(c))}</p>
          <p class="form-error" role="alert"></p>
          <p class="form-actions"><button class="do primary" type="submit">Save</button><button class="do" type="button" data-action="close-forms">Cancel</button></p>
        </form>`;
}

/** The category a form says: one tapped, or typed. "" when neither. */
export function formCategory(form: HTMLFormElement): string {
  const d = new FormData(form);
  const tapped = d.get("cat");
  const typed = d.get("category");
  if (typeof tapped === "string" && tapped !== "") return tapped;
  // With categories offered and none chosen, the box is out of sight, so what's in it doesn't count.
  return typeof typed === "string" && (tapped === "" || form.querySelector('[name="cat"]') === null) ? typed.trim() : "";
}
