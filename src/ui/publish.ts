// Story W2 (ADR-0042): publishing an item or a check-in as a post on your public site. A form, then
// a preview of exactly what goes public, then GitHub's editor holding the post; cycle-in records it
// once you say it's committed. Pure HTML.
import type { PublishedPost, SavedPost } from "../core/types";
import type { Site, SiteEntry } from "../core/site";
import { actionsUrl, postUrl } from "../core/site";
import { commitUrl, type Build } from "../core/postbuild";
import { SAME_ADDRESS, keyFormHtml } from "./sitekey";
import { MAX_ALT, MAX_BODY, MAX_IMAGES, MAX_TITLE } from "../core/post";
import { dayKey } from "../core/time";
import { esc, fmtDay } from "./format";

export interface PublishFields {
  title: string;
  tags: string;
  video: string;
  notes: string;
}

/** Story W3: a photo chosen for the post, already cleaned on this device. */
export interface PublishPhoto {
  /** Its id in this device's own store (ADR-0050). */
  id: string;
  /** Absent when the post came from another device and its photos haven't yet (ADR-0051). */
  blob?: Blob;
  /** An object URL for the thumbnail and the Save link; empty with no picture. */
  url: string;
  alt: string;
}

export interface PublishUi {
  /** This form's own id, so a re-render only keeps what was typed into this one. */
  key: string;
  /** The page it was opened on (its hash), where it shows. */
  place: string;
  /** Story W12: the History row it was started from, which it opens under. */
  row?: string;
  /** Story W13: shown at the top of its page: brought back after a reload, or by Continue. */
  atTop?: boolean;
  /** What the form held when it opened; absent once it has been brought back. */
  start?: PublishFields;
  /** And its photos then, as `photosKey` has them. */
  startPhotos?: string;
  /** Story W10: the saved post this is a change to. */
  postId?: string;
  /** Story W10: asking "Delete this saved post?", or saving it now. */
  askDelete?: boolean;
  saving?: boolean;
  /** Story W20 (ADR-0055): the site picked in the form; without one, the item's last or the first. */
  slot?: string;
  /** What it's about: an item, or (ADR-0049) a category. */
  itemId?: string;
  category?: string;
  entryId?: string;
  stage: "edit" | "preview";
  /** GitHub was opened from the preview, so "I've committed it" is the next thing to press. */
  opened?: boolean;
  fields: PublishFields;
  photos: PublishPhoto[];
  /** Photos being cleaned, so the form says so. */
  reading?: number;
  error: string;
  /** Set on preview: what will be committed. */
  preview?: {
    dir: string;
    date: string;
    markdown: string;
    /** Story W19 (ADR-0054): the name it was written with, so a change since rewrites it. */
    author?: string;
    url: string;
    fits: boolean;
    title: string;
    category: string;
    tags: string[];
    video?: string;
    notes: string;
    /** Story W3: with photos, the files to save (index.md first) and GitHub's upload page. */
    files?: { name: string; url: string }[];
    upload?: string;
    /** Story W11: this device's share sheet takes these files, and how sharing them went. */
    share?: "can" | "shared" | "failed";
    alts: string[];
  };
}

function photosEdit(p: PublishUi): string {
  const rows = p.photos
    .map(
      (ph, i) => `
        <div class="pub-photo">
          ${ph.blob === undefined ? `<span class="pub-missing">not on this device</span>` : `<img src="${esc(ph.url)}" alt="" />`}
          <label>What photo ${String(i + 1)} shows <input type="text" name="alt-${String(i)}" data-photo="${esc(ph.id)}" maxlength="${String(MAX_ALT)}" value="${esc(ph.alt)}" required /></label>
          <button type="button" class="do small" data-action="publish-photo-remove" data-n="${String(i)}" aria-label="Remove photo ${String(i + 1)}">Remove</button>
        </div>`
    )
    .join("");
  const busy = p.reading !== undefined ? `<p class="sub" role="status">Cleaning ${String(p.reading)} ${p.reading === 1 ? "photo" : "photos"}…</p>` : "";
  const missing = p.photos.some((ph) => ph.blob === undefined)
    ? `<p class="sub">Photos marked “not on this device” are on the one you saved this post on. Back up photos there (under <b>Background…</b>) and import that file here, or remove them from the post.</p>`
    : "";
  const add =
    p.photos.length < MAX_IMAGES
      ? `<label class="do pub-add">Add photos…<input type="file" accept="image/*" multiple data-pub-photos /></label>`
      : `<p class="sub">That's the most for one post (${String(MAX_IMAGES)}).</p>`;
  return `
    <fieldset class="pub-photos">
      <legend>Photos</legend>
      <p class="sub">Each photo is redrawn on this device before anything leaves it, which takes out its location and every other hidden detail.</p>
      ${rows}${missing}${busy}${add}
    </fieldset>`;
}

/** The photos of a post as one value, to tell whether they've changed. */
export const photosKey = (photos: readonly { id: string; alt: string }[]): string => JSON.stringify(photos.map((p) => [p.id, p.alt]));

/** Story W13: whether there's anything in it to lose. */
export const touched = (p: PublishUi): boolean => {
  const s = p.start;
  const f = p.fields;
  return (
    s === undefined || p.stage === "preview" || photosKey(p.photos) !== (p.startPhotos ?? "[]") || p.reading !== undefined ||
    f.title !== s.title || f.tags !== s.tags || f.video !== s.video || f.notes !== s.notes
  );
};

/** Story W13: on other pages, the post being written is a line away. */
export function unfinishedHtml(what: string, saved: boolean): string {
  return `
    <section class="panel unfinished" aria-label="Unfinished post">
      <p>${saved ? `Your changes to the saved post about “${esc(what)}” aren't finished. They're` : `Your post about “${esc(what)}” isn't finished. It's`} kept on this device.</p>
      <p class="pub-actions">${btn("publish-continue", "Continue", true)}${btn("publish-keep", saved ? "Save changes" : "Save for later")}${btn("publish-cancel", saved ? "Discard changes" : "Discard")}</p>
    </section>`;
}

/** Story W13: one post at a time; starting another asks about the first. */
export function oneAtATimeHtml(current: string, next: string, saved: boolean): string {
  return `
    <section class="panel publish" aria-labelledby="pub-title">
      <header><h2 id="pub-title">You have an unfinished post</h2></header>
      <p>It's about “${esc(current)}”, and it's kept on this device. There's room for one at a time.</p>
      <p class="pub-actions">${btn("publish-continue", "Continue that one", true)}${btn("publish-keep-replace", `Save it, and go on to “${next}”`)}${btn("publish-replace", `${saved ? "Discard its changes" : "Discard it"}, and go on to “${next}”`)}${btn("publish-ask-cancel", "Cancel")}</p>
    </section>`;
}

const btn = (action: string, label: string, primary = false): string =>
  `<button type="button" class="do${primary ? " primary" : ""}" data-action="${action}">${esc(label)}</button>`;

/** Story W11: the ways this device can publish. `key`: the repo its key reaches. */
export interface PublishWays {
  key?: string;
  busy?: boolean;
  addKey: "can" | "same-address";
  keyForm?: { error: string; busy: boolean };
}

/** Story W20 (ADR-0055): the choice of site, shown only with more than one. */
export interface SiteChoice {
  readonly all: readonly SiteEntry[];
  readonly slot: string;
}

function siteChoiceHtml(c: SiteChoice | undefined): string {
  if (c === undefined) return "";
  const opts = c.all.map((s) => `<option value="${esc(s.slot)}"${s.slot === c.slot ? " selected" : ""}>${esc(s.site.repo)}</option>`).join("");
  return `<label>Site <select name="site">${opts}</select></label>`;
}

export function publishHtml(p: PublishUi, site: Site | undefined, what: string, ways: PublishWays = { addKey: "can" }, sites?: SiteChoice): string {
  const err = p.error !== "" ? `<p class="status error" role="alert">${esc(p.error)}</p>` : "";
  if (site === undefined || p.stage === "edit" || p.preview === undefined) {
    const f = p.fields;
    const saved = p.postId !== undefined;
    const keep = btn("publish-keep", saved ? "Save changes" : site === undefined ? "Save" : "Save for later", site === undefined);
    const hint =
      site === undefined
        ? "Save it to publish later, or just for you. To publish, you'll need a public site: about 15 minutes, best on a computer."
        : `Nothing is public until you commit it on GitHub. Preview shows exactly what will be. ${saved ? "It's saved, not published, and can stay that way." : "Or save it to publish later, or just for you."}`;
    const first =
      site === undefined
        ? `${keep}<button type="button" class="do" data-action="whatnext-start" data-qsid="site">Start your public site</button>`
        : `<button class="do primary" type="submit">Preview</button>${keep}`;
    const actions =
      p.askDelete === true
        ? `<div class="pub-delete" role="group" aria-labelledby="pub-del">
            <p id="pub-del"><b>Delete this saved post?</b> It goes from your lists, and its photos from this device. Its words stay in cycle-in's log and in your backups, as everything you log does.</p>
            <p class="pub-actions">${btn("publish-delete", "Delete it")}${btn("publish-delete-keep", "Keep it")}</p></div>`
        : `<p class="pub-actions">${first}${saved ? btn("publish-delete-ask", "Delete…") : ""}${btn("publish-cancel", saved ? "Close" : "Cancel")}</p>`;
    return `
      <section class="panel publish" aria-labelledby="pub-title">
        <header><h2 id="pub-title">Post about ${esc(what)}</h2></header>
        <p class="sub">${hint}</p>
        <form data-form="publish" data-key="${esc(p.key)}" class="pub-form">
          ${siteChoiceHtml(sites)}
          <label>Title <input type="text" name="title" maxlength="${String(MAX_TITLE)}" value="${esc(f.title)}" required /></label>
          <label>Tags <input type="text" name="tags" value="${esc(f.tags)}" placeholder="comma, separated (optional)" /></label>
          <label>Video <input type="url" name="video" value="${esc(f.video)}" placeholder="https://… (optional)" /></label>
          ${photosEdit(p)}
          <label>Notes <textarea name="notes" rows="5" maxlength="${String(MAX_BODY)}" placeholder="What you did, what you noticed (Markdown works)">${esc(f.notes)}</textarea></label>
          ${actions}
        </form>
        ${err}
      </section>`;
  }
  const v = p.preview;
  // Ryan's design pass (2026-12-23): the way to publish is numbered steps, with the next one to press
  // the primary button; going back, saving and cancelling are quieter, below.
  const own = `<button type="button" class="do${p.opened === true ? " primary" : ""}" data-action="publish-done">I've committed it</button>`;
  const rest = `<p class="pub-quiet">${btn("publish-edit", "Edit")}${btn("publish-keep", p.postId !== undefined ? "Save changes" : "Save for later")}${btn("publish-cancel", p.postId !== undefined ? "Close" : "Cancel")}</p>`;
  const steps = manualSteps(v, own, p.opened === true);
  const where = `<p class="sub">${ways.key !== undefined ? "It's" : "After you commit, it's"} on your site in a minute or two, at ${esc(postUrl(site, v.dir))}</p>`;
  if (ways.key !== undefined) {
    // Story W11 (ADR-0046): with this device's key, one tap; GitHub by hand is still there.
    return `
    <section class="panel publish" aria-labelledby="pub-title">
      <header><h2 id="pub-title">This is what will be public</h2></header>
      ${previewFields(p, v)}
      <p>Publish puts it on your site from this device, in one commit to <b>${esc(ways.key)}</b>.</p>
      <p class="pub-actions"><button type="button" class="do primary" data-action="publish-commit"${ways.busy === true ? " disabled" : ""}>${ways.busy === true ? "Publishing…" : "Publish"}</button></p>
      ${err}
      ${where}
      ${rest}
      <details class="pub-other"${p.error !== "" ? " open" : ""}><summary>Or publish it on GitHub yourself</summary>${steps}</details>
      <p class="sub">${btn("key-forget", "Forget this device's key")}</p>
    </section>`;
  }
  return `
    <section class="panel publish" aria-labelledby="pub-title">
      <header><h2 id="pub-title">This is what will be public</h2></header>
      ${previewFields(p, v)}
      ${steps}
      ${where}
      ${err}
      ${rest}
      ${keyHtml(site, ways)}
    </section>`;
}

/** Story W11: where adding a key is offered, or the steps to add one. */
function keyHtml(site: Site, ways: PublishWays): string {
  if (ways.addKey === "same-address") return `<p class="sub pub-key">${esc(SAME_ADDRESS)}</p>`;
  const f = ways.keyForm;
  if (f === undefined) return `<p class="sub pub-key">Publish in one tap from this device: ${btn("key-open", "Add a key…")}</p>`;
  return `
      <div class="pub-keyform" role="group" aria-labelledby="key-title">
        <h3 id="key-title">Publish in one tap from this device</h3>
        ${keyFormHtml(site, f, btn("key-cancel", "Cancel"))}
      </div>`;
}

/** How to publish it on GitHub by hand, as numbered steps ending in `own` ("I've committed it").
 * `opened`: GitHub has been opened, so its button is no longer the primary one. */
function manualSteps(v: NonNullable<PublishUi["preview"]>, own: string, opened: boolean): string {
  if (v.files !== undefined && v.upload !== undefined) return photoSteps(v, own, opened);
  const first = v.fits
    ? `<li>Open GitHub. It opens with the post filled in: press <b>Commit changes</b> there.
        <p><a class="do${opened ? "" : " primary"} pub-link" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer" data-action="publish-opened">Open GitHub to commit</a></p></li>`
    : `<li>This post is too long to carry in a link. Copy it, open GitHub's editor, paste it in, and press <b>Commit changes</b>.
        <p class="pub-actions"><button type="button" class="do${opened ? "" : " primary"}" data-action="publish-copy">Copy the post</button>
        <a class="do pub-link" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer" data-action="publish-opened">Open GitHub's editor</a></p></li>`;
  return `
      <ol class="pub-steps">
        ${first}
        <li>Come back here once it's committed.<p>${own}</p></li>
      </ol>`;
}

/** The post's date as people read it; the file keeps the full one. */
function dateText(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

function previewFields(p: PublishUi, v: NonNullable<PublishUi["preview"]>): string {
  const photos = p.photos
    .map((ph, i) => `<figure class="pub-thumb"><img src="${esc(ph.url)}" alt="${esc(v.alts[i] ?? "")}" /><figcaption>${esc(v.alts[i] ?? "")}</figcaption></figure>`)
    .join("");
  return `
    <dl class="pub-preview">
      <dt>Title</dt><dd>${esc(v.title)}</dd>
      <dt>Category</dt><dd>${esc(v.category)}</dd>
      ${v.tags.length > 0 ? `<dt>Tags</dt><dd>${v.tags.map(esc).join(", ")}</dd>` : ""}
      <dt>Date</dt><dd>${esc(dateText(v.date))}</dd>
      ${v.video !== undefined ? `<dt>Video</dt><dd>${esc(v.video)}</dd>` : ""}
      ${v.notes !== "" ? `<dt>Notes</dt><dd class="pub-notes">${esc(v.notes)}</dd>` : ""}
      ${photos !== "" ? `<dt>Photos</dt><dd class="pub-thumbs">${photos}</dd>` : ""}
    </dl>
    <details class="pub-file"><summary>The file: posts/${esc(v.dir)}/index.md</summary><pre>${esc(v.markdown)}</pre></details>`;
}

/** Story W3: a post with photos goes up as one commit on GitHub's upload page. */
function photoSteps(v: NonNullable<PublishUi["preview"]>, own: string, opened: boolean): string {
  const files = v.files ?? [];
  const n = String(files.length);
  const all = files.length === 2 ? "both files" : `all ${n} files`;
  const saves = files
    .map((f) => `<li><a class="do small" href="${esc(f.url)}" download="${esc(f.name)}">Save ${esc(f.name)}</a></li>`)
    .join("");
  return `
      <ol class="pub-steps">
        <li>${
          v.share === undefined || v.share === "failed"
            ? `Save the post and its photos: ${n} files.
          ${v.share === "failed" ? `<p role="alert">Sharing them didn't work here. Save them instead.</p>` : ""}
          <p><button type="button" class="do primary" data-action="publish-save-all">Save all ${n}</button></p>`
            : `Share the post and its photos, ${all} at once. Choose <b>Save to Files</b>, or wherever you keep files.
          <p><button type="button" class="do${v.share === "shared" ? "" : " primary"}" data-action="publish-share">${v.share === "shared" ? "Share the files again" : "Share the files"}</button></p>
          ${v.share === "shared" ? `<p role="status">Done. Remember where you saved them, for the next step.</p>` : ""}`
        }
          <details class="pub-each"${v.share === "failed" ? " open" : ""}><summary>Or save them one at a time</summary><ul class="pub-files">${saves}</ul></details>
        </li>
        <li><a class="do${opened ? "" : " primary"} pub-link" href="${esc(v.upload ?? "")}" target="_blank" rel="noopener noreferrer" data-action="publish-opened">Open GitHub's upload page</a>
          <p>Add ${all} together, then press <b>Commit changes</b>. The site needs the post and its photos in the same commit.</p></li>
        <li>Come back here once it's committed.<p>${own}</p></li>
      </ol>`;
}

/** The details' line about the build. `build`: what GitHub said, "looking" while asking, or
 * "unknown" when there's no commit to ask about or GitHub has nothing. */
export function buildHtml(site: Site, build: Build | "looking" | "unknown"): string {
  const watch = (url: string, label: string): string => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
  const state =
    build === "looking"
      ? `<p role="status">Finding its build on GitHub…</p>`
      : build === "unknown"
        ? `<p>cycle-in can't see this post's build from here. ${watch(actionsUrl(site), "Your site's builds on GitHub")} lists them all; the newest at the time it was published is this one.</p>`
        : build.state === "building"
          ? `<p role="status"><b>Building.</b> It's on your site a minute or so after this finishes. ${watch(build.url, "Watch it build on GitHub")}: when it's done, its deploy step shows the address.</p>`
          : build.state === "live"
            ? `<p role="status"><b>Built and on your site.</b> ${watch(build.url, "Its build on GitHub")}</p>`
            : `<p role="alert"><b>Its build didn't finish.</b> ${watch(build.url, "GitHub says why")}. The post is committed; running the build again usually puts it up.</p>`;
  return state;
}

/** A post's details: where it is, and its build on GitHub. */
export function postDetailHtml(p: PublishedPost, site: Site, build: Build | "looking" | "unknown"): string {
  return `
    <section class="panel post-detail" aria-labelledby="pd-title">
      <header><h2 id="pd-title">“${esc(p.title)}”</h2><button type="button" class="do" data-action="post-detail-close">Close</button></header>
      <dl class="pub-preview">
        <dt>Published</dt><dd>${esc(fmtDay(p.at.slice(0, 10)))}</dd>
        <dt>On your site</dt><dd><a href="${esc(postUrl(site, p.dir))}" target="_blank" rel="noopener noreferrer">${esc(postUrl(site, p.dir))}</a></dd>
        ${p.commit !== undefined ? `<dt>Commit</dt><dd><a class="mono" href="${esc(commitUrl(site, p.commit))}" target="_blank" rel="noopener noreferrer">${esc(p.commit.slice(0, 7))}</a></dd>` : ""}
      </dl>
      <div class="pd-build">${buildHtml(site, build)}</div>
    </section>`;
}

/** Story W10: the saved posts about an item or a category, newest first. A tap anywhere on a row
 * opens it in the form; its title is the button, for the keyboard and screen readers.
 * `aboutOf` (story W14): on the page with all of them, what each is about, and its page. */
export function savedHtml(posts: readonly SavedPost[], aboutOf?: (p: SavedPost) => { name: string; href: string } | undefined): string {
  if (posts.length === 0) return "";
  const rows = [...posts]
    .reverse()
    .map((p) => {
      const title = p.title === "" ? "(no title yet)" : p.title;
      const n = p.photos.length;
      const day = fmtDay(dayKey(new Date(p.at)));
      const about = aboutOf?.(p);
      const on = about !== undefined ? ` <span class="about">about <a href="${esc(about.href)}">${esc(about.name)}</a></span>` : "";
      return `<li data-saved-row><span class="when">${esc(day)}</span> <span class="what"><button class="savedlink" data-action="saved-open" data-post="${esc(p.id)}" aria-label="Open the saved post ${esc(title)}, ${esc(day)}">${esc(title)}</button>${on}</span>${n > 0 ? ` <span class="amount">${String(n)} ${n === 1 ? "photo" : "photos"}</span>` : ""}</li>`;
    })
    .join("");
  const photos = posts.some((p) => p.photos.length > 0)
    ? `<p class="sub">The words are in your regular backup. The photos go in the photos backup. <button class="do small" data-action="open-background">Photos backup…</button></p>`
    : "";
  return `
    <section class="panel saved-posts" aria-labelledby="saved-title">
      <header><h2 id="saved-title">Saved posts</h2><span class="sub">not published</span></header>
      <ul class="detlog">${rows}</ul>${photos}
    </section>`;
}

/** The item's posts, newest first, each linking to its page on the site. */
/** Each post's link and details go to the site it went to (W20); with more than one, it's named. */
export function postsHtml(posts: readonly PublishedPost[], siteOf: (p: PublishedPost) => Site | undefined, named = false): string {
  if (posts.length === 0) return "";
  const rows = [...posts]
    .reverse()
    .map((p) => {
      const when = fmtDay(p.at.slice(0, 10));
      const site = siteOf(p);
      const title = site !== undefined ? `<a href="${esc(postUrl(site, p.dir))}" target="_blank" rel="noopener noreferrer">${esc(p.title)}</a>` : esc(p.title);
      const more = site !== undefined ? ` <button type="button" class="do small" data-action="post-detail" data-dir="${esc(p.dir)}" aria-label="Details of ${esc(p.title)}, ${esc(when)}">Details</button>` : "";
      const on = named && site !== undefined ? ` <small class="sub">on ${esc(site.repo)}</small>` : "";
      return `<li><span class="when">${esc(when)}</span> ${title}${on}${more}</li>`;
    })
    .join("");
  return `
    <section class="panel">
      <header><h2>On your site</h2><span class="sub">${String(posts.length)} ${posts.length === 1 ? "post" : "posts"}</span></header>
      <ul class="detlog posts">${rows}</ul>
    </section>`;
}
