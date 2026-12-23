// A category's own page, the parts that aren't rows (docs/stories.md, the design pass). Pure HTML.
import { type CategoryInfo, MAX_RESEARCH_URL, childrenOf } from "../core/categories";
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

/** Where newcomers to research start (research-kit ADR-0019): it's kept there, with the tools. */
export const RESEARCH_WALKTHROUGH = "https://github.com/randallard/research-kit/blob/main/docs/walkthrough.md";

/** An address as it's said on the page: without the scheme or a last slash. */
export const saidUrl = (url: string): string => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

/** ADR-0068: what researching an effort is, where to start, and where its research ended up. */
export function researchHtml(cat: string, info: CategoryInfo, others: readonly string[], error: string): string {
  const has = info.research !== undefined;
  return `
        <h3 id="research-title">Research ${esc(cat)}</h3>
        <p>Find out what's worth doing before you do it. You start with a question, look at the best evidence, check each source, and decide what to do. It gets a site of its own, to come back to or send people to.</p>
        <p>You do it on a computer, with Claude Code as a research partner. It's public unless you choose otherwise.</p>
        <p class="form-actions"><a class="do${has ? "" : " primary"}" href="${RESEARCH_WALKTHROUGH}" target="_blank" rel="noopener noreferrer">Open the walkthrough</a></p>
        <form class="itemform" data-form="research" data-cat="${esc(cat)}" aria-labelledby="research-title">
          <label>Where is your research? <input type="text" inputmode="url" name="url" maxlength="${String(MAX_RESEARCH_URL)}" value="${esc(info.research ?? "")}" placeholder="you.github.io/research-${esc(cat.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "topic")}" autocomplete="off" autocapitalize="none" spellcheck="false" /></label>
          <p>${has ? "Empty it to take the link off." : `Once it has an address, paste it here, and ${esc(cat)} links to it.`}</p>
          ${error !== "" ? `<p class="form-error" role="alert">${esc(error)}</p>` : ""}
          <p class="form-actions"><button class="do${has ? " primary" : ""}" type="submit">Save</button><button class="do" type="button" data-action="research-close">${has ? "Cancel" : "Not yet"}</button></p>
        </form>
        ${others.length > 0 ? `<p>Or research ${others.map((o) => `<button type="button" class="linkish" data-action="research-open" data-cat="${esc(o)}">${esc(o)}</button>`).join(", ")}.</p>` : ""}`;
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
