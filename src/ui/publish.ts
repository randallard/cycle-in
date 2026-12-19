// Story W2 (ADR-0042): publishing an item or a check-in as a post on your public site. A form, then
// a preview of exactly what goes public, then GitHub's editor holding the post; cycle-in records it
// once you say it's committed. Pure HTML.
import type { PublishedPost } from "../core/types";
import type { Site } from "../core/site";
import { postUrl } from "../core/site";
import { MAX_ALT, MAX_BODY, MAX_IMAGES, MAX_TITLE } from "../core/post";
import { esc } from "./format";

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
  blob: Blob;
  /** An object URL for the thumbnail and the Save link. */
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
  /** What it's about: an item, or (ADR-0049) a category. */
  itemId?: string;
  category?: string;
  entryId?: string;
  stage: "edit" | "preview";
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
    alts: string[];
  };
}

function photosEdit(p: PublishUi): string {
  const rows = p.photos
    .map(
      (ph, i) => `
        <div class="pub-photo">
          <img src="${esc(ph.url)}" alt="" />
          <label>What photo ${String(i + 1)} shows <input type="text" name="alt-${String(i)}" data-photo="${esc(ph.url)}" maxlength="${String(MAX_ALT)}" value="${esc(ph.alt)}" required /></label>
          <button type="button" class="do small" data-action="publish-photo-remove" data-n="${String(i)}" aria-label="Remove photo ${String(i + 1)}">Remove</button>
        </div>`
    )
    .join("");
  const busy = p.reading !== undefined ? `<p class="sub" role="status">Cleaning ${String(p.reading)} ${p.reading === 1 ? "photo" : "photos"}…</p>` : "";
  const add =
    p.photos.length < MAX_IMAGES
      ? `<label class="pub-add">Add photos <input type="file" accept="image/*" multiple data-pub-photos /></label>`
      : `<p class="sub">That's the most for one post (${String(MAX_IMAGES)}).</p>`;
  return `
    <fieldset class="pub-photos">
      <legend>Photos</legend>
      <p class="sub">Each photo is redrawn on this device before anything leaves it, which takes out its location and every other hidden detail.</p>
      ${rows}${busy}${add}
    </fieldset>`;
}

/** Story W13: whether there's anything in it to lose. */
export const touched = (p: PublishUi): boolean => {
  const s = p.start;
  const f = p.fields;
  return (
    s === undefined || p.stage === "preview" || p.photos.length > 0 || p.reading !== undefined ||
    f.title !== s.title || f.tags !== s.tags || f.video !== s.video || f.notes !== s.notes
  );
};

/** Story W13: on other pages, the post being written is a line away. */
export function unfinishedHtml(what: string): string {
  return `
    <section class="panel unfinished" aria-label="Unfinished post">
      <p>Your post about “${esc(what)}” isn't finished. It's kept on this device.</p>
      <p class="pub-actions">${btn("publish-continue", "Continue", true)}${btn("publish-cancel", "Discard")}</p>
    </section>`;
}

/** Story W13: one post at a time; starting another asks about the first. */
export function oneAtATimeHtml(current: string, next: string): string {
  return `
    <section class="panel publish" aria-labelledby="pub-title">
      <header><h2 id="pub-title">You have an unfinished post</h2></header>
      <p>It's about “${esc(current)}”, and it's kept on this device. There's room for one at a time.</p>
      <p class="pub-actions">${btn("publish-continue", "Continue that one", true)}${btn("publish-replace", `Discard it, and write about “${next}”`)}${btn("publish-ask-cancel", "Cancel")}</p>
    </section>`;
}

const btn = (action: string, label: string, primary = false): string =>
  `<button type="button" class="do${primary ? " primary" : ""}" data-action="${action}">${esc(label)}</button>`;

export function publishHtml(p: PublishUi, site: Site | undefined, what: string): string {
  const err = p.error !== "" ? `<p class="status error" role="alert">${esc(p.error)}</p>` : "";
  if (site === undefined) {
    return `
      <section class="panel publish" aria-labelledby="pub-title">
        <header><h2 id="pub-title">Publish ${esc(what)}</h2></header>
        <p>Posts go on your public site, and you haven't started one yet. It takes about 15 minutes, best on a computer.</p>
        <p class="pub-actions"><button type="button" class="do primary" data-action="whatnext-start" data-qsid="site">Start your public site</button>${btn("publish-cancel", "Cancel")}</p>
      </section>`;
  }
  if (p.stage === "edit" || p.preview === undefined) {
    const f = p.fields;
    return `
      <section class="panel publish" aria-labelledby="pub-title">
        <header><h2 id="pub-title">Publish ${esc(what)}</h2></header>
        <p class="sub">Nothing is public until you commit it on GitHub. Next you'll see exactly what will be. What you write is kept on this device until you publish or cancel.</p>
        <form data-form="publish" data-key="${esc(p.key)}" class="pub-form">
          <label>Title <input type="text" name="title" maxlength="${String(MAX_TITLE)}" value="${esc(f.title)}" required /></label>
          <label>Tags <input type="text" name="tags" value="${esc(f.tags)}" placeholder="comma, separated (optional)" /></label>
          <label>Video <input type="url" name="video" value="${esc(f.video)}" placeholder="https://… (optional)" /></label>
          ${photosEdit(p)}
          <label>Notes <textarea name="notes" rows="5" maxlength="${String(MAX_BODY)}" placeholder="What you did, what you noticed (Markdown works)">${esc(f.notes)}</textarea></label>
          <p class="pub-actions"><button class="do primary" type="submit">Preview</button>${btn("publish-cancel", "Cancel")}</p>
        </form>
        ${err}
      </section>`;
  }
  const v = p.preview;
  if (v.files !== undefined && v.upload !== undefined) return photoPreview(p, v, site);
  const open = v.fits
    ? `<a class="do primary pub-link" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer" data-action="publish-opened">Open GitHub to commit</a>`
    : `<button type="button" class="do primary" data-action="publish-copy">Copy the post</button>
       <a class="do pub-link" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer" data-action="publish-opened">Open GitHub's editor</a>`;
  return `
    <section class="panel publish" aria-labelledby="pub-title">
      <header><h2 id="pub-title">This is what will be public</h2></header>
      ${previewFields(p, v)}
      <p>${
        v.fits
          ? "GitHub opens with the post filled in. Press <b>Commit changes</b> there, then come back."
          : "This post is too long to carry in a link. Copy it, open GitHub's editor, paste it in, and press <b>Commit changes</b>."
      }</p>
      <p class="pub-actions">${open}${btn("publish-done", "I've committed it")}${btn("publish-edit", "Edit")}${btn("publish-cancel", "Cancel")}</p>
      <p class="sub">After you commit, it's on your site in a minute or two, at ${esc(postUrl(site, v.dir))}</p>
      ${err}
    </section>`;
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
      <dt>Date</dt><dd>${esc(v.date)}</dd>
      ${v.video !== undefined ? `<dt>Video</dt><dd>${esc(v.video)}</dd>` : ""}
      <dt>Notes</dt><dd class="pub-notes">${v.notes !== "" ? esc(v.notes) : "<i>none</i>"}</dd>
      ${photos !== "" ? `<dt>Photos</dt><dd class="pub-thumbs">${photos}</dd>` : ""}
    </dl>
    <details class="pub-file"><summary>The file: posts/${esc(v.dir)}/index.md</summary><pre>${esc(v.markdown)}</pre></details>`;
}

/** Story W3: a post with photos goes up as one commit on GitHub's upload page. */
function photoPreview(p: PublishUi, v: NonNullable<PublishUi["preview"]>, site: Site): string {
  const files = v.files ?? [];
  const n = String(files.length);
  const saves = files
    .map((f) => `<li><a class="do small" href="${esc(f.url)}" download="${esc(f.name)}">Save ${esc(f.name)}</a></li>`)
    .join("");
  return `
    <section class="panel publish" aria-labelledby="pub-title">
      <header><h2 id="pub-title">This is what will be public</h2></header>
      ${previewFields(p, v)}
      <ol class="pub-steps">
        <li>Save these ${n} files.
          <ul class="pub-files">${saves}</ul>
          <button type="button" class="do" data-action="publish-save-all">Save all ${n}</button>
        </li>
        <li><a class="do primary pub-link" href="${esc(v.upload ?? "")}" target="_blank" rel="noopener noreferrer" data-action="publish-opened">Open GitHub's upload page</a>
          <p>Add all ${n} files together, then press <b>Commit changes</b>. The site needs the post and its photos in the same commit.</p></li>
        <li>Come back here and press <b>I've committed it</b>.</li>
      </ol>
      <p class="pub-actions">${btn("publish-done", "I've committed it")}${btn("publish-edit", "Edit")}${btn("publish-cancel", "Cancel")}</p>
      <p class="sub">After you commit, it's on your site in a minute or two, at ${esc(postUrl(site, v.dir))}</p>
      ${p.error !== "" ? `<p class="status error" role="alert">${esc(p.error)}</p>` : ""}
    </section>`;
}

/** The item's posts, newest first, each linking to its page on the site. */
export function postsHtml(posts: readonly PublishedPost[], site: Site | undefined): string {
  if (posts.length === 0) return "";
  const rows = [...posts]
    .reverse()
    .map((p) => {
      const when = p.at.slice(0, 10);
      const title = site !== undefined ? `<a href="${esc(postUrl(site, p.dir))}" target="_blank" rel="noopener noreferrer">${esc(p.title)}</a>` : esc(p.title);
      return `<li><span class="when mono">${esc(when)}</span> ${title}</li>`;
    })
    .join("");
  return `
    <section class="panel">
      <header><h2>on your site</h2><span class="sub">${String(posts.length)} ${posts.length === 1 ? "post" : "posts"}</span></header>
      <ul class="detlog posts">${rows}</ul>
    </section>`;
}
