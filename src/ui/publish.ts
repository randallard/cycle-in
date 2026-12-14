// Story W2 (ADR-0042): publishing an item or a check-in as a post on your public site. A form, then
// a preview of exactly what goes public, then GitHub's editor holding the post; cycle-in records it
// once you say it's committed. Pure HTML.
import type { PublishedPost } from "../core/types";
import type { Site } from "../core/site";
import { postUrl } from "../core/site";
import { MAX_BODY, MAX_TITLE } from "../core/post";
import { esc } from "./format";

export interface PublishFields {
  title: string;
  tags: string;
  video: string;
  notes: string;
}

export interface PublishUi {
  itemId: string;
  entryId?: string;
  stage: "edit" | "preview";
  fields: PublishFields;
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
  };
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
        <p class="sub">Nothing is public until you commit it on GitHub. Next you'll see exactly what will be.</p>
        <form data-form="publish" class="pub-form">
          <label>Title <input type="text" name="title" maxlength="${String(MAX_TITLE)}" value="${esc(f.title)}" required /></label>
          <label>Tags <input type="text" name="tags" value="${esc(f.tags)}" placeholder="comma, separated (optional)" /></label>
          <label>Video <input type="url" name="video" value="${esc(f.video)}" placeholder="https://… (optional)" /></label>
          <label>Notes <textarea name="notes" rows="5" maxlength="${String(MAX_BODY)}" placeholder="What you did, what you noticed (Markdown works)">${esc(f.notes)}</textarea></label>
          <p class="pub-actions"><button class="do primary" type="submit">Preview</button>${btn("publish-cancel", "Cancel")}</p>
        </form>
        ${err}
      </section>`;
  }
  const v = p.preview;
  const open = v.fits
    ? `<a class="do primary pub-link" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer" data-action="publish-opened">Open GitHub to commit</a>`
    : `<button type="button" class="do primary" data-action="publish-copy">Copy the post</button>
       <a class="do pub-link" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer" data-action="publish-opened">Open GitHub's editor</a>`;
  return `
    <section class="panel publish" aria-labelledby="pub-title">
      <header><h2 id="pub-title">This is what will be public</h2></header>
      <dl class="pub-preview">
        <dt>Title</dt><dd>${esc(v.title)}</dd>
        <dt>Category</dt><dd>${esc(v.category)}</dd>
        ${v.tags.length > 0 ? `<dt>Tags</dt><dd>${v.tags.map(esc).join(", ")}</dd>` : ""}
        <dt>Date</dt><dd>${esc(v.date)}</dd>
        ${v.video !== undefined ? `<dt>Video</dt><dd>${esc(v.video)}</dd>` : ""}
        <dt>Notes</dt><dd class="pub-notes">${v.notes !== "" ? esc(v.notes) : "<i>none</i>"}</dd>
      </dl>
      <details class="pub-file"><summary>The file: posts/${esc(v.dir)}/index.md</summary><pre>${esc(v.markdown)}</pre></details>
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
