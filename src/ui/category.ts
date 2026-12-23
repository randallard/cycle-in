// A category's own page, the parts that aren't rows (docs/stories.md, the design pass). Pure HTML.
import { type CategoryInfo, childrenOf } from "../core/categories";
import { MAX_CATEGORY } from "../core/quickstart";
import { minutesByCategory, minutesByCategoryTree } from "../core/rollup";
import type { State } from "../core/types";
import { minutesText } from "./board";
import { catColor, esc } from "./format";

/** Its time for today, the week and the month; and with categories under it, how today's is made up. */
export function categoryTimeHtml(state: State, cat: string, cats: readonly string[], now: Date): string {
  const [day, week, month] = (["day", "week", "month"] as const).map((p) => minutesByCategoryTree(state.logEntries, state.categories, p, now)[cat] ?? 0);
  const cell = (text: string, m: number | undefined): string => `<div><dt>${text}</dt><dd>${minutesText(m ?? 0)}</dd></div>`;
  const kids = childrenOf(state.categories, cat);
  const own = minutesByCategory(state.logEntries, "day", now)[cat] ?? 0;
  const tree = minutesByCategoryTree(state.logEntries, state.categories, "day", now);
  const leg = (c: string, m: number, name: string, href: boolean): string =>
    `${href ? `<a class="leg" href="#focus/${encodeURIComponent(c)}">` : `<div class="leg">`}<span class="dot" style="background:${catColor(c, cats)}"></span><span class="cat">${esc(name)}</span><span class="delta">${minutesText(m)}</span>${href ? "</a>" : "</div>"}`;
  return `
        <dl class="cat-time" aria-label="Time on ${esc(cat)}">${cell("Today", day)}${cell("This week", week)}${cell("This month", month)}</dl>
        ${
          kids.length > 0
            ? `<div class="includes" role="group" aria-label="Today, by what's in ${esc(cat)}">${leg(cat, own, `${cat} itself`, false)}${kids.map((k) => leg(k, tree[k] ?? 0, k, true)).join("")}</div>`
            : ""
        }`;
}

/** Its name, what it's part of, and whether it's a skill or an effort (story B2, ADR-0025). */
export function arrangeHtml(cat: string, info: CategoryInfo, parents: readonly string[]): string {
  const kind = (value: string, text: string, on: boolean): string =>
    `<label class="pick"><input type="radio" name="label" value="${value}"${on ? " checked" : ""} /><span>${text}</span></label>`;
  return `
        <form class="itemform" data-form="arrange" data-cat="${esc(cat)}" aria-label="Arrange ${esc(cat)}">
          <label>What's it called? <input type="text" name="name" maxlength="${String(MAX_CATEGORY)}" value="${esc(cat)}" required autocomplete="off" /></label>
          <label>Is it part of something bigger? <select name="parent">
            <option value="">No, it stands on its own</option>
            ${parents.map((c) => `<option value="${esc(c)}"${info.parent === c ? " selected" : ""}>${esc(c)}</option>`).join("")}
          </select></label>
          <p>Its time then counts for both.</p>
          <fieldset><legend>What kind of thing is it?</legend>
            <div class="picks">${kind("", "Just a category", info.label === undefined)}${kind("skill", "A skill I practice", info.label === "skill")}${kind("effort", "An effort I work on", info.label === "effort")}</div></fieldset>
          <p class="form-error" role="alert"></p>
          <p class="form-actions"><button class="do primary" type="submit">Save</button><button class="do" type="button" data-action="arrange-close">Cancel</button></p>
        </form>`;
}

/** Time on the category itself, not on one of its items. */
export function logCategoryHtml(cat: string): string {
  return `
        <form class="itemform" data-form="panel-log" data-cat="${esc(cat)}" aria-label="Log time on ${esc(cat)}">
          <label>How many minutes? <input type="number" name="minutes" min="1" max="1440" inputmode="numeric" required /></label>
          <label>What did you do? <input type="text" name="notes" maxlength="200" autocomplete="off" placeholder="A note, if you like" aria-label="note" /></label>
          <details class="more-fields"><summary>More</summary>
            <label>A group within the category <input type="text" name="subCategory" maxlength="60" autocomplete="off" /></label>
            <label>Tags, with commas between <input type="text" name="tags" maxlength="120" autocomplete="off" /></label></details>
          <p class="form-actions"><button class="do primary" type="submit">Save log</button><button class="do" type="button" data-action="close-forms">Cancel</button></p>
        </form>`;
}
