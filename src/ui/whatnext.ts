// Story O8's What next? card, and story O10's quick start for moving to another device (pure HTML).
import type { Site } from "../core/site";
import { MAX_AUTHOR, NEW_ORG_URL, actionsUrl, buildUrl, inviteMessage, pagesUrl, membersUrl, peopleUrl, repoUrl, settingsUrl, templateUrl } from "../core/site";
import type { ItemState } from "../core/types";
import type { DeviceStep, PostStep, SiteStep, WhatNextEntry } from "../core/whatnext";
import { SAME_ADDRESS, keyFormHtml, type KeyOpts } from "./sitekey";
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
  /** Story W19 (ADR-0054): your name for posts, already in the log. */
  readonly author?: string | undefined;
  /** Story W18: sharing a site (ADR-0056) or joining one (ADR-0057), and the organization typed. */
  readonly mode?: "share" | "join";
  readonly org?: string | undefined;
  /** W18: the site a join link named, before it's saved. */
  readonly prefill?: Site | undefined;
  /** W18: Share is offered, rather than only Copy. */
  readonly canShare?: boolean;
  /** A word on the card about what was just done, such as the message copied. */
  readonly note?: string;
  /** Story W20 (ADR-0055): your sites, when O11 asks whether to change one or add another. */
  readonly choose?: readonly { readonly slot: string; readonly site: Site }[];
  /** Story O13: the items offered for a first post. */
  readonly candidates?: readonly ItemState[];
  /** Story W11: this device's key, for O11's last step and O13. */
  readonly key?: KeyOpts;
}

const qbtn = (verb: string, label: string, primary = false): string =>
  `<button type="button" class="do${primary ? " primary" : ""}" data-action="guide" data-step="${verb}">${esc(label)}</button>`;

/** A link that does a step's work on GitHub, in a new tab, so the steps stay open here. */
const ghLink = (href: string, label: string): string =>
  `<a class="do primary qs-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;

function siteInner(step: SiteStep, opts: DeviceOpts): string {
  const s = opts.site;
  const shareMode = opts.mode === "share";
  switch (step) {
    case "share-intro":
      return `
        <h2>Share a site with someone</h2>
        <p>A new site you both post to, each from your own cycle-in. Each of you publishes in one tap with your own key, and every post is signed with the name of whoever wrote it.</p>
        <p>It lives in a free GitHub <b>organization</b> you both belong to, because GitHub only lets a key reach your own repos or an organization's. Your own site, if you have one, stays as it is.</p>
        <p class="qs-hint">Best on a computer. It needs a free GitHub account (<a href="https://github.com/signup" target="_blank" rel="noopener noreferrer">make one</a>). At the end, cycle-in writes a message for you to send your partner.</p>
        <p class="qs-actions">${qbtn("next", "Next", true)}</p>`;
    case "org":
      return `
        <h2>Make a free organization</h2>
        <ol class="qs-steps">
          <li>On GitHub, choose the <b>Free</b> plan, give the organization a name, and say it belongs to your personal account.</li>
          <li>Its name is in your shared site's address, like <b>our-farm.github.io</b>, so pick one you're both happy with.</li>
          <li>GitHub may offer to invite people now. Skip that: it comes at the end.</li>
        </ol>
        <p class="qs-actions">${ghLink(NEW_ORG_URL, "Make an organization on GitHub")}</p>
        <form data-form="org" class="qs-form">
          <label>The organization's name <input type="text" name="org" value="${esc(opts.org ?? "")}" placeholder="e.g. our-farm" autocomplete="off" autocapitalize="none" /></label>
          <p class="qs-actions"><button class="do primary" type="submit">Next</button></p>
        </form>`;
    case "join-intro":
      return `
        <h2>Join a shared site</h2>
        <p>${opts.prefill !== undefined ? `<b>${esc(opts.prefill.owner)}</b> shared <b>${esc(opts.prefill.repo)}</b> with you.` : "Someone shared a site with you."} To post to it from here, you need to be in their GitHub organization.</p>
        <ol class="qs-steps">
          <li>Open GitHub's email inviting you to join, and press <b>Join</b>. If you don't have a GitHub account, it helps you make one (free).</li>
          <li>Then come back here.</li>
        </ol>
        <p class="qs-actions">${qbtn("next", "I've joined", true)}</p>`;
    case "invite": {
      const org = s?.owner ?? opts.org ?? "";
      const msg = s !== undefined ? inviteMessage(opts.address, s) : "";
      return `
        <h2>Invite your partner</h2>
        <ol class="qs-steps">
          <li>Let members post, once for the organization: on its <b>Member privileges</b> page, under <b>Base permissions</b>, choose <b>Write</b> and confirm. Until then they can only read. It covers every repo in the organization.</li>
          <li>On your organization's <b>People</b> page, press <b>Invite member</b> and type their email address (or their GitHub name), then <b>Invite</b>.</li>
          <li>Send them this message. Its link opens cycle-in at <b>Join a shared site</b>, with this site filled in.</li>
        </ol>
        ${org !== "" ? `<p class="qs-actions">${ghLink(membersUrl(org), "Open Member privileges")}${ghLink(peopleUrl(org), "Open People on GitHub")}</p>` : ""}
        <pre class="qs-message">${esc(msg)}</pre>
        <p class="qs-actions">${opts.canShare === true ? `<button type="button" class="do primary" data-action="invite-share">Share the message</button>` : ""}<button type="button" class="do${opts.canShare === true ? "" : " primary"}" data-action="invite-copy">Copy the message</button>${qbtn("finish", "Done")}</p>
        <p class="qs-hint">Once they've made their key, it waits for you to approve it on GitHub in the organization's <b>Settings → Personal access tokens → Pending requests</b>.</p>`;
    }
    case "intro":
      return `
        <h2>Start your public site</h2>
        <p>A site of your own on GitHub Pages, for the things you choose to share from cycle-in: posts, pages for each item, and feeds people can follow.</p>
        <p>Don't worry about getting the details right. The title, your name and the words about it are all easy to change later, so just get started.</p>
        <p class="qs-hint">Best on a computer. It needs a free GitHub account (<a href="https://github.com/signup" target="_blank" rel="noopener noreferrer">make one</a>). cycle-in never holds your GitHub password. At the end you can give this device a key, so Publish puts posts on your site for you; that's up to you.</p>
        <p class="qs-actions">${qbtn("next", "Next", true)}</p>`;
    case "template":
      return `
        <h2>Make your site's repo</h2>
        <p>GitHub opens a copy of the cycle-in site template for you to name. A short name works best, like <b>my-cycle-in</b>; it becomes part of your site's address. Leave it public, then press <b>Create repository</b>.</p>
        <p>If you fill in <b>Description</b>, it becomes the line about your site.</p>
        <p class="qs-hint">Your copy holds only your settings and posts. The part that builds it is shared, so its fixes reach your site by themselves: it keeps itself up to date.</p>
        <p class="qs-hint">Any name will do for now. Your site's title can be changed whenever you like. You can rename the repo too, but that changes your site's address, so it's easiest before you share it.</p>
        ${shareMode && opts.org !== undefined ? `<p class="qs-hint">It opens with <b>${esc(opts.org)}</b> as the owner. If it shows your own name instead, choose <b>${esc(opts.org)}</b> under <b>Owner</b>.</p>` : ""}
        <p class="qs-actions">${ghLink(templateUrl(shareMode ? opts.org : undefined), "Open the template on GitHub")}${qbtn("next", "Done, next")}</p>`;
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
        ${
          opts.mode === "join"
            ? `<h2>The shared site, and your name</h2>
        <p>${opts.prefill !== undefined ? "The site's address is filled in from your link." : "Paste the site's address from GitHub, like <b>https://github.com/our-farm/our-site</b>."} Put in the name to sign your posts with. It's kept in your cycle-in, so every device you use knows it.</p>`
            : `<h2>Paste your repo's address</h2>
        <p>From your browser's address bar on GitHub, like <b>https://github.com/you/my-cycle-in</b>. It's kept in your cycle-in, so every device you use knows it.</p>`
        }
        <form data-form="site" class="qs-form">
          <label>Repo address <input type="url" name="repo" value="${esc(s !== undefined ? repoUrl(s) : opts.prefill !== undefined ? repoUrl(opts.prefill) : "")}" placeholder="e.g. https://github.com/you/my-cycle-in" autocomplete="off" /></label>
          <label><span>Your name on posts <small>(optional)</small></span> <input type="text" name="author" value="${esc(opts.author ?? "")}" maxlength="${String(MAX_AUTHOR)}" autocomplete="name" /></label>
          <p class="qs-hint">For a site you share: each post you publish is signed with it. Leave it empty and your posts are signed with the name in your site's settings.</p>
          <p class="qs-actions"><button class="do primary" type="submit">Save</button></p>
        </form>`;
    case "settings":
      return `
        <h2>Name your site</h2>
        <p>Your site's title, your name and a line about it are in <b>site.yaml</b>. Any it leaves out come from your repo: its name is the title and its <b>About</b> text is the line about it. If those suit you, there's nothing to edit: press <b>Done, next</b>.</p>
        <ol class="qs-steps">
          <li>Open <b>site.yaml</b> on GitHub.</li>
          <li>On the line to change (<b>title</b>, <b>author</b> or <b>description</b>), take the <b>#</b> off the front if there is one, then change the text after the colon.</li>
          <li>Press <b>Commit changes</b>. Each commit rebuilds your site.</li>
        </ol>
        <p class="qs-hint">Next you'll see your site. If something's not right, come back here with <b>← Back</b> and edit again, as often as you like.</p>
        <p class="qs-actions">${s !== undefined ? ghLink(settingsUrl(s), "Edit site.yaml on GitHub") : ""}${qbtn("next", "Done, next")}</p>`;
    case "ready":
      return `
        <h2>Your site is on its way</h2>
        <p>If you changed site.yaml, it's already building. If you didn't, start the first build: open <b>CI</b> on GitHub, press <b>Run workflow</b>, then the green <b>Run workflow</b>.</p>
        ${s !== undefined ? `<p><a href="${esc(buildUrl(s))}" target="_blank" rel="noopener noreferrer">Start the first build on GitHub</a></p>` : ""}
        <p>It takes a few minutes. Your site will be at:</p>
        <p>${s !== undefined ? `<a href="${esc(pagesUrl(s))}" target="_blank" rel="noopener noreferrer">${esc(pagesUrl(s))}</a>` : ""}</p>
        <p class="qs-hint">Until the first build finishes, that address shows GitHub's <b>404</b> page. That's expected. You can watch the build on GitHub: when the newest run there has a green tick, reload your site.</p>
        ${s !== undefined ? `<p><a href="${esc(actionsUrl(s))}" target="_blank" rel="noopener noreferrer">Watch it build on GitHub</a></p>` : ""}
        <h3>Check it, change it</h3>
        <p>Once it's up, look it over. To change the title, your name or the line about it, edit site.yaml again; the site rebuilds after each commit, in a few minutes.</p>
        ${s !== undefined ? `<p><a href="${esc(settingsUrl(s))}" target="_blank" rel="noopener noreferrer">Edit site.yaml again</a></p>` : ""}
        <p class="qs-hint">After that, each item's page has <b>Create a post…</b> to put one on it. This quick start stays on <b>What next?</b> with <b>Again</b>, to come back to naming your site later.</p>
        <p class="qs-actions">${qbtn("next", "Next", true)}</p>`;
    case "key":
      return keyStep(opts, shareMode ? "next" : "finish");
  }
}

/** Story O11's last step (W11): optional, a key so this device's Publish is one tap. */
function keyStep(opts: DeviceOpts, done: "next" | "finish" = "finish"): string {
  const s = opts.site;
  const k = opts.key;
  const head = `<h2>Publish from cycle-in in one tap</h2>`;
  if (s === undefined || k === undefined) return `${head}<p class="qs-actions">${qbtn(done, "Done", true)}</p>`;
  if (k.same) return `${head}<p>${esc(SAME_ADDRESS)}</p><p class="qs-actions">${qbtn(done, "Done", true)}</p>`;
  if (k.has !== undefined)
    return `${head}<p>This device has a key to <b>${esc(k.has)}</b>. On a post's preview, <b>Publish</b> puts it on your site in one commit.</p><p class="qs-actions">${qbtn(done, "Done", true)}</p>`;
  return `
    ${head}
    <p>Optional. Without a key, publishing gives you the post's files and GitHub's page to commit them, and that works on any device. With a key, <b>Publish</b> does it all from this device in one tap.</p>
    <p class="qs-hint">The key is made on GitHub and can only change your site's repo. Each device you publish from gets its own. Best done on that device.</p>
    <div class="pub-keyform" role="group" aria-label="Add a key">${keyFormHtml(s, k.form ?? { error: "", busy: false }, "")}</div>
    <p class="qs-actions">${qbtn(done, "Not now")}</p>`;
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
    <p>A post is one of your items, or one check-in, on your site${site !== undefined ? ` at <a href="${esc(pagesUrl(site))}" target="_blank" rel="noopener noreferrer">${esc(pagesUrl(site))}</a>` : ""}. You'll see exactly what goes public before anything does, and ${
      opts.key?.has !== undefined
        ? `nothing is published until you press <b>Publish</b>, which puts it on your site in one commit with this device's key.`
        : "nothing is published until you commit it on GitHub. With photos, you share or save all the files in one go, then add them there."
    }</p>
    ${postKeyOffer(opts)}
    <p class="qs-hint">Not ready to publish? <b>Save for later</b> keeps a post on its item's page and under <b>Saved posts</b> on the board, and it can stay just for you. Each item's page has <b>Create a post…</b>, and each check-in with a note or a link has <b>create post</b>, whenever you want another. On History, the gear's <b>Create a post…</b> starts one from anything you've logged.</p>
    <h3>What's it about?</h3>
    ${choices}`;
}

/** Story W11 on O13: adding a key, when this device has none and may keep one. */
function postKeyOffer(opts: DeviceOpts): string {
  const k = opts.key;
  const s = opts.site;
  if (s === undefined || k === undefined || k.same || k.has !== undefined) return "";
  if (k.form === undefined)
    return `<p class="qs-hint">Rather skip GitHub? Give this device a key, and <b>Publish</b> does it in one tap: <button type="button" class="do" data-action="key-open">Add a key…</button></p>`;
  return `<div class="pub-keyform" role="group" aria-label="Add a key">${keyFormHtml(s, k.form, `<button type="button" class="do" data-action="key-cancel">Cancel</button>`)}</div>`;
}

/** Story W20 (ADR-0055): O11 again, with a site already: change one, or add another. */
function chooseSiteHtml(sites: readonly { readonly slot: string; readonly site: Site }[]): string {
  const change = sites
    .map((s) => `<button type="button" class="do" data-action="guide" data-step="change" data-slot="${esc(s.slot)}">Change ${esc(s.site.repo)}</button>`)
    .join("");
  return `
        <h2>Your public ${sites.length === 1 ? "site" : "sites"}</h2>
        <p>Change ${sites.length === 1 ? "your site's" : "a site's"} address or your name on its posts, or add another site, such as one you share.</p>
        <p class="qs-actions">${change}${qbtn("add", "Add another site", true)}</p>`;
}

/** Story W18: Share a site again, with a site already: invite someone to one, or share a new one. */
function chooseInviteHtml(sites: readonly { readonly slot: string; readonly site: Site }[]): string {
  const invite = sites
    .map((s) => `<button type="button" class="do" data-action="guide" data-step="invite-to" data-slot="${esc(s.slot)}">Invite someone to ${esc(s.site.repo)}</button>`)
    .join("");
  return `
        <h2>Share a site with someone</h2>
        <p>Get the message for your partner again, with the link to join, or share a new site.</p>
        <p class="qs-hint">Someone can only post to a site in an organization they belong to, so invite them on the organization's People page first; the message's step has the link.</p>
        <p class="qs-actions">${invite}${qbtn("add", "Share a new site", sites.length === 0)}</p>`;
}

/** One step of a guided quick start (O10, O11, O13), in the QuickStart's frame. */
export function guideHtml(
  g: { id: "device"; step: DeviceStep } | { id: "site"; step: SiteStep } | { id: "post"; step: PostStep },
  first: boolean,
  opts: DeviceOpts
): string {
  const inner = g.id === "site" && opts.choose !== undefined ? (opts.mode === "share" ? chooseInviteHtml(opts.choose) : chooseSiteHtml(opts.choose)) : g.id === "site" ? siteInner(g.step, opts) : g.id === "post" ? postInner(g.step, opts) : deviceInner(g.step, opts);
  const err =
    opts.error !== ""
      ? `<p class="status error" role="alert">${esc(opts.error)}</p>`
      : opts.note !== undefined && opts.note !== ""
        ? `<p class="status" role="status">${esc(opts.note)}</p>`
        : "";
  const back = first ? "" : qbtn("back", "← Back");
  return `
    <div class="board quickstart">
      <div class="top"><h1>cycle-in</h1><span class="date">${g.id === "site" ? (opts.mode === "share" ? "Share a site" : opts.mode === "join" ? "Join a shared site" : "Your public site") : g.id === "post" ? "Your first post" : "Another device"}</span><nav>${back}${qbtn("close", "Close")}</nav></div>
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
          <li>On the welcome there, press <b>Import my backup</b>. If it opens on a board instead, use <b>Import backup…</b>.</li>
          <li>Choose the backup file: it's in the email you sent yourself, or in your synced folder.</li>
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
          <li>On the other device, import that file with <b>Import backup…</b> too. It asks which style to use there.</li>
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
