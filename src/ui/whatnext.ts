// Story O8's What next? card, and story O10's quick start for moving to another device (pure HTML).
import type { Site } from "../core/site";
import { actionsUrl, pagesUrl, repoUrl, settingsUrl, templateUrl } from "../core/site";
import type { ItemState } from "../core/types";
import type { DeviceStep, PostStep, SiteStep, WhatNextEntry } from "../core/whatnext";
import { esc } from "./format";

/** Where the card is: on the board (it can be put away), opened from the top bar (closed again),
 * or on the QuickStart's last screen. */
export type WhatNextPlace = "board" | "opened" | "walk";

export function whatNextHtml(entries: readonly WhatNextEntry[], place: WhatNextPlace): string {
  const rows = entries
    .map(
      (e) => `
      <li class="${e.done ? "done" : ""}">
        <div class="wn-text">
          <b>${esc(e.title)}</b>${e.done ? ' <span class="chip kind">done</span>' : ""}
          <span>${esc(e.blurb)} About ${String(e.minutes)} minutes.</span>
          ${e.needs !== undefined ? `<small>${esc(e.needs)}</small>` : ""}
        </div>
        <button type="button" class="do${e.done ? "" : " primary"}" data-action="whatnext-start" data-qsid="${e.id}" aria-label="${esc(`${e.done ? "Again" : "Start"}: ${e.title}`)}">${e.done ? "Again" : "Start"}</button>
      </li>`
    )
    .join("");
  const foot =
    place === "board"
      ? `<p class="wn-foot"><button type="button" class="do" data-action="whatnext-dismiss">Put this away</button> <small>It's always under <b>What next?</b> at the top.</small></p>`
      : place === "opened"
        ? `<p class="wn-foot"><button type="button" class="do" data-action="whatnext-close">Close</button></p>`
        : "";
  return `
    <section class="what-next" aria-labelledby="wn-title-${place}">
      <h2 id="wn-title-${place}">What next?</h2>
      <p>Short quick starts, whenever you like. Each one can be left and picked up later.</p>
      <ul>${rows}</ul>
      ${foot}
    </section>`;
}

export interface DeviceOpts {
  /** Where this cycle-in is served from, to open on the other device. */
  readonly address: string;
  /** A backup plan is chosen (K1); without one, backing up here sets the recommended one. */
  readonly hasPlan: boolean;
  readonly error: string;
  /** Story O11: the site already in the log (W1). */
  readonly site?: Site | undefined;
  /** Story O13: the items offered for a first post. */
  readonly candidates?: readonly ItemState[];
}

const qbtn = (verb: string, label: string, primary = false): string =>
  `<button type="button" class="do${primary ? " primary" : ""}" data-action="guide" data-step="${verb}">${esc(label)}</button>`;

/** A link that does a step's work on GitHub, in a new tab, so the steps stay open here. */
const ghLink = (href: string, label: string): string =>
  `<a class="do primary qs-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;

function siteInner(step: SiteStep, opts: DeviceOpts): string {
  const s = opts.site;
  switch (step) {
    case "intro":
      return `
        <h2>Start your public site</h2>
        <p>A site of your own on GitHub Pages, for the things you choose to share from cycle-in: posts, pages for each item, and feeds people can follow.</p>
        <p class="qs-hint">Best on a computer. It needs a free GitHub account (<a href="https://github.com/signup" target="_blank" rel="noopener noreferrer">make one</a>). cycle-in never holds a password or a key for it.</p>
        <p class="qs-actions">${qbtn("next", "Next", true)}</p>`;
    case "template":
      return `
        <h2>Make your site's repo</h2>
        <p>GitHub opens a copy of the cycle-in-site template for you to name. A short name works best, like <b>my-cycle-in</b>; it becomes part of your site's address. Leave it public, then press <b>Create repository</b>.</p>
        <p class="qs-actions">${ghLink(templateUrl(), "Open the template on GitHub")}${qbtn("next", "Done, next")}</p>`;
    case "pages":
      return `
        <h2>Turn on Pages</h2>
        <ol class="qs-steps">
          <li>In your new repo, open <b>Settings → Pages</b> and set <b>Source</b> to <b>GitHub Actions</b>.</li>
          <li>Then <b>Settings → Secrets and variables → Actions → Variables</b>. Under <b>Repository variables</b> (not environment variables), add <b>DEPLOY_PAGES</b> with the value <b>true</b>.</li>
        </ol>
        <p class="qs-hint">If your phone writes <b>True</b>, that's fine: GitHub doesn't mind the capital.</p>
        <p class="qs-actions">${qbtn("next", "Done, next", true)}</p>`;
    case "address":
      return `
        <h2>Paste your repo's address</h2>
        <p>From your browser's address bar on GitHub, like <b>https://github.com/you/my-cycle-in</b>. It's kept in your cycle-in, so every device you use knows it.</p>
        <form data-form="site" class="qs-form">
          <label>Repo address <input type="url" name="repo" value="${esc(s !== undefined ? repoUrl(s) : "")}" placeholder="e.g. https://github.com/you/my-cycle-in" autocomplete="off" /></label>
          <p class="qs-actions"><button class="do primary" type="submit">Save</button></p>
        </form>`;
    case "settings":
      return `
        <h2>Name your site</h2>
        <p>Its title, your name and a line about it are in <b>site.yaml</b>. GitHub's editor opens on it; change what you like and press <b>Commit changes</b>.</p>
        <p class="qs-actions">${s !== undefined ? ghLink(settingsUrl(s), "Edit site.yaml on GitHub") : ""}${qbtn("next", "Done, next")}</p>`;
    case "ready":
      return `
        <h2>Your site is on its way</h2>
        <p>GitHub builds it after each change, in a few minutes. It will be at:</p>
        <p>${s !== undefined ? `<a href="${esc(pagesUrl(s))}" target="_blank" rel="noopener noreferrer">${esc(pagesUrl(s))}</a>` : ""}</p>
        <p class="qs-hint">Until the first build finishes, that address shows GitHub's <b>404</b> page. That's expected. You can watch the build on GitHub: when the newest run there has a green tick, reload your site.</p>
        ${s !== undefined ? `<p><a href="${esc(actionsUrl(s))}" target="_blank" rel="noopener noreferrer">Watch it build on GitHub</a></p>` : ""}
        <p class="qs-hint">After that, each item's page has <b>Publish…</b> to put a post on it.</p>
        <p class="qs-actions">${qbtn("finish", "Done", true)}</p>`;
  }
}

/** Story O13: choose what your first post is about; W2's publish form, on that item's page, does
 * the rest. */
function postInner(_step: PostStep, opts: DeviceOpts): string {
  const items = opts.candidates ?? [];
  const site = opts.site;
  const choices =
    items.length === 0
      ? `<p>Add something to keep up with first: a skill, a task or a video. Then come back here.</p>`
      : `<ul class="qs-choices">${items
          .map(
            (i) =>
              `<li><button type="button" class="do" data-action="whatnext-publish" data-item="${esc(i.id)}">${esc(i.name)}</button></li>`
          )
          .join("")}</ul>`;
  return `
    <h2>Publish your first post</h2>
    <p>A post is one of your items, or one check-in, on your site${site !== undefined ? ` at <a href="${esc(pagesUrl(site))}" target="_blank" rel="noopener noreferrer">${esc(pagesUrl(site))}</a>` : ""}. You'll see exactly what goes public before anything does, and nothing is published until you commit it on GitHub.</p>
    <p class="qs-hint">Each item's page also has <b>Publish…</b>, and each check-in with a note or a link has <b>publish</b>, whenever you want another.</p>
    <h3>What's it about?</h3>
    ${choices}`;
}

/** One step of a guided quick start (O10, O11, O13), in the QuickStart's frame. */
export function guideHtml(
  g: { id: "device"; step: DeviceStep } | { id: "site"; step: SiteStep } | { id: "post"; step: PostStep },
  first: boolean,
  opts: DeviceOpts
): string {
  const inner = g.id === "site" ? siteInner(g.step, opts) : g.id === "post" ? postInner(g.step, opts) : deviceInner(g.step, opts);
  const err = opts.error !== "" ? `<p class="status error" role="alert">${esc(opts.error)}</p>` : "";
  const back = first ? "" : qbtn("back", "← Back");
  return `
    <div class="board quickstart">
      <div class="top"><h1>cycle-in</h1><span class="date">${g.id === "site" ? "Your public site" : g.id === "post" ? "Your first post" : "Another device"}</span><nav>${back}${qbtn("close", "Close")}</nav></div>
      <section class="qs-card" aria-live="polite">${inner}${err}</section>
    </div>`;
}

function deviceInner(step: DeviceStep, opts: DeviceOpts): string {
  let inner = "";
  switch (step) {
    case "backup":
      inner = `
        <h2>Use cycle-in on another device</h2>
        <p>cycle-in keeps everything in this browser. To use it somewhere else, make a backup here and import it there.</p>
        ${opts.hasPlan ? "" : `<p class="qs-hint">This also sets your backup reminder to the recommended one: by email, once a day. You can change it any time from <b>Back up</b>.</p>`}
        <p class="qs-actions">${qbtn("backup", "Back up this device", true)}${qbtn("next", "I have a recent backup")}</p>`;
      break;
    case "other":
      inner = `
        <h2>On the other device</h2>
        <ol class="qs-steps">
          <li>Open cycle-in at <a href="${esc(opts.address)}">${esc(opts.address)}</a>.</li>
          <li>Skip the background, then choose <b>I'll find my way</b>.</li>
          <li>Press <b>Import bundle…</b> and choose the backup file: it's in the email you sent yourself, or in your synced folder.</li>
        </ol>
        <p>Importing adds what's in the file. It never removes anything already there.</p>
        <p class="qs-actions">${qbtn("next", "Next", true)}</p>`;
      break;
    case "photos":
      inner = `
        <h2>Your photos too?</h2>
        <p>Photos are backed up on their own: they're bigger, and change less often.</p>
        <ol class="qs-steps">
          <li>Here, open <b>Background…</b> and choose <b>Back up photos</b>.</li>
          <li>On the other device, import that file with <b>Import bundle…</b> too. It asks which style to use there.</li>
        </ol>
        <p class="qs-actions">${qbtn("photos", "Open my photos")}${qbtn("next", "Next", true)}</p>`;
      break;
    case "after":
      inner = `
        <h2>That's it</h2>
        <p>The two devices don't keep each other up to date by themselves. Keep backing up the one you use most, and import its newest backup on the other to bring it up to date.</p>
        <p class="qs-actions">${qbtn("finish", "Done", true)}</p>`;
      break;
  }
  return inner;
}
