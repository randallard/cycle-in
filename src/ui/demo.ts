// Story J2 (ADR-0080, ADR-0081): the Demo mode page, where what's private is ticked and it's switched.
import { byTopLevel, withUnder } from "../core/categories";
import type { Privacy } from "../core/demo";
import type { ItemState, State } from "../core/types";
import { catColor, esc } from "./format";

export const DEMO_BAR = `<a href="#private"><b>Demo mode</b> <span>Turn off…</span></a>`;

export interface PhotoCount {
  readonly all: number;
  readonly private: number;
}

const count = (n: number, one: string): string => `${String(n)} ${one}${n === 1 ? "" : "s"}`;

const top = (dateStr: string, status: string): string => `
        <div class="top">
          <h1><a href="#">cycle-in</a></h1>
          <span class="date">${esc(dateStr)}</span>
          <nav><a href="#">← board</a></nav>
        </div>
        ${status}`;

/** In demo mode: the way out, and nothing about what's hidden. */
export function demoOnHtml(dateStr: string, status: string): string {
  return `
      <div class="board private">${top(dateStr, status)}
        <section class="panel" aria-labelledby="private-title">
          <h2 id="private-title">Demo mode is on</h2>
          <p>Private things are left out of every page on this device. Anything you do here is real, and goes in your log.</p>
          <p class="demo-switch"><button class="do" data-action="demo-off">Turn off and show everything</button></p>
        </section>
      </div>`;
}

/** In demo mode, in place of a page that's hidden. */
export function demoHiddenHtml(dateStr: string, status: string): string {
  return `
      <div class="board private">${top(dateStr, status)}
        <section class="panel"><p class="empty">Sharing isn't shown in demo mode.</p></section>
      </div>`;
}

/** What turning it on will do, in numbers, so something forgotten is noticed first. */
export function demoSays(state: State, p: Privacy, photos: PhotoCount): string {
  const items = Object.values(state.items).filter((i) => !i.archived);
  const hidden = items.filter((i) => p.hidesItem(i.id)).length;
  const said = (shown: number, one: string, off: number): string => `${count(shown, one)}${off > 0 ? ` (${String(off)} hidden)` : ""}`;
  const parts = [said(items.length - hidden, "item", hidden), ...(photos.all > 0 ? [said(photos.all - photos.private, "background photo", photos.private)] : [])];
  return `It will show ${parts.join(" and ")}.`;
}

export function privateHtml(dateStr: string, status: string, state: State, cats: readonly string[], p: Privacy, photos: PhotoCount): string {
  const shared = new Set(state.sharedCategories.map((g) => g.category));
  let n = 0;
  /** Named by the thing alone; what's said about it changes with the tick, so it's a description. */
  const box = (attrs: string, name: string, on: boolean, says: string, fixed = false): string => {
    const id = `mark-${String(++n)}`;
    const described = says !== "" ? ` aria-describedby="${id}-says"` : "";
    return `<label class="mark"><input type="checkbox" ${attrs} aria-labelledby="${id}"${described}${on ? " checked" : ""}${fixed ? " disabled" : ""} /><span class="name" id="${id}">${esc(name)}</span>${says !== "" ? `<small id="${id}-says">${esc(says)}</small>` : ""}</label>`;
  };
  const items = Object.values(state.items).sort((a, b) => a.name.localeCompare(b.name));
  const itemRow = (it: ItemState): string => {
    // Not its own mark, and its category isn't hidden: it's shared, or its sub-category is private.
    const fixed = p.hidesItem(it.id) && !p.items.has(it.id);
    const says = it.shared === true ? "shared, so always hidden" : fixed ? "in something private" : it.archived ? "archived" : "";
    return `<li>${box(`data-action="mark-item" data-item="${esc(it.id)}"`, it.name, p.hidesItem(it.id), says, fixed || it.shared === true)}</li>`;
  };
  const groups = byTopLevel(state.categories, cats).map((g) => {
    const color = catColor(g.top, cats);
    /** A private category's own row says what goes with it, so nothing under it is listed again. */
    const covered = new Set<string>();
    const rows = [{ category: g.top, depth: 0 }, ...g.under].flatMap(({ category, depth }) => {
      if (covered.has(category)) return [];
      const hidden = p.hidesCategory(category);
      const within = hidden ? withUnder(state.categories, category) : new Set([category]);
      if (hidden) for (const c of within) covered.add(c);
      const mine = items.filter((it) => within.has(it.category));
      const always = shared.has(category);
      const says = [always ? "shared, so always hidden" : "", hidden && mine.length > 0 ? `and everything in it (${count(mine.length, "item")})` : "", mine.length === 0 && depth === 0 && g.under.length === 0 ? "nothing in it now" : ""].filter((x) => x !== "").join(", ");
      return [`
              <li class="cat" style="--depth:${String(Math.min(depth, 3))}">${box(`data-action="mark-category" data-cat="${esc(category)}"`, category, hidden, says, always)}
                ${!hidden && mine.length > 0 ? `<ul>${mine.map(itemRow).join("")}</ul>` : ""}</li>`];
    });
    return `<li class="mark-group" style="--c:${color}"><ul>${rows.join("")}</ul></li>`;
  });
  return `
      <div class="board private">${top(dateStr, status)}
        <section class="panel" aria-labelledby="private-title">
          <h2 id="private-title">Demo mode</h2>
          <p>Show someone cycle-in, or stream it, without what's private. Tick those things below, then turn it on.</p>
          <div class="demo-switch"><button class="do primary" data-action="demo-on">Turn on demo mode</button><p>${esc(demoSays(state, p, photos))}</p></div>
          <h3 id="marks-title">What's private?</h3>
          ${groups.length > 0 ? `<ul class="marks" aria-labelledby="marks-title">${groups.join("")}</ul>` : `<p>Nothing to tick yet. Add an item first.</p>`}
          ${photos.all > 0 ? `<h3>Background photos</h3>
          <p>${photos.private > 0 ? `${String(photos.private)} of ${String(photos.all)} private.` : "None are private."}</p>
          <p><button class="do" data-action="open-background" data-to="photos">Choose photos…</button></p>` : ""}
          <h3>What it doesn't do</h3>
          <ul class="kept-list">
            <li><b>Read your notes.</b> One that mentions something private still shows if it's on something that isn't.</li>
            <li><b>Lock anything.</b> Anyone holding this device can turn it off, and backups still hold everything.</li>
          </ul>
        </section>
      </div>`;
}
