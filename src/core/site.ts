// Story W1 (ADR-0035): your public site is its own repo, made from the cycle-in-site template; its
// address is a fact in your own log (`site-set`), never a constant in the code. Pure.

/** The template every public site starts from. A fork's owner starts from the same one. W16
 * (cycle-in-site's ADR-0015): just a site's own files, built by cycle-in-site's action at v1. */
export const SITE_TEMPLATE = { owner: "rk-cycle-in", repo: "cycle-in-site-starter" } as const;

export interface Site {
  owner: string;
  repo: string;
}

const NAME = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/; // a GitHub user or organisation name
const REPO = /^[A-Za-z0-9._-]{1,100}$/;

/** The site's repo from what someone pastes: its GitHub address (`https://github.com/me/site`, with
 * or without `.git` or a trailing slash) or its Pages address (`https://me.github.io/site/`).
 * Anything else, undefined. */
export function parseSite(text: string): Site | undefined {
  let u: URL;
  try {
    u = new URL(text.trim());
  } catch {
    return undefined;
  }
  if (u.protocol !== "https:") return undefined;
  const parts = u.pathname.split("/").filter((p) => p !== "");
  const host = u.hostname.toLowerCase();
  let owner: string | undefined;
  let repo: string | undefined;
  if (host === "github.com" && parts.length >= 2) {
    owner = parts[0];
    repo = parts[1]?.replace(/\.git$/, "");
  } else if (host.endsWith(".github.io") && parts.length >= 1) {
    owner = host.slice(0, -".github.io".length);
    repo = parts[0];
  }
  if (owner === undefined || repo === undefined || !NAME.test(owner) || !REPO.test(repo) || repo === "." || repo === "..") {
    return undefined;
  }
  return { owner, repo };
}

export const repoUrl = (s: Site): string => `https://github.com/${s.owner}/${s.repo}`;
/** Where GitHub Pages serves a project repo. A custom domain (site.yaml's `url`) isn't known here. */
export const pagesUrl = (s: Site): string => {
  const host = `${s.owner.toLowerCase()}.github.io`;
  // A repo named after the host is the owner's user site, served at the root (as the site's own paths do).
  return s.repo.toLowerCase() === host ? `https://${host}/` : `https://${host}/${s.repo}/`;
};
/** A post's page on the site. */
export const postUrl = (s: Site, dir: string): string => `${pagesUrl(s)}posts/${dir}/`;
/** GitHub's editor on the site's settings file. */
export const settingsUrl = (s: Site): string => `${repoUrl(s)}/edit/main/site.yaml`;
/** The site repo's Actions runs, where its build and deploy can be watched. */
export const actionsUrl = (s: Site): string => `${repoUrl(s)}/actions`;
/** The site's build workflow, where Run workflow starts a build without a commit. */
export const buildUrl = (s: Site): string => `${repoUrl(s)}/actions/workflows/ci.yml`;
/** GitHub's "Use this template" page for the site template. */
export const templateUrl = (): string =>
  `https://github.com/new?template_owner=${SITE_TEMPLATE.owner}&template_name=${SITE_TEMPLATE.repo}`;

/** Story W19 (ADR-0054): the longest name a post is signed with. */
export const MAX_AUTHOR = 80;

/** A name to sign posts with, tidied; undefined when there's none, or it's too long. */
export function cleanAuthor(a: unknown): string | undefined {
  if (typeof a !== "string") return undefined;
  const t = a.trim().replace(/\s+/g, " ");
  return t === "" || t.length > MAX_AUTHOR ? undefined : t;
}

/** Your name for posts (ADR-0054), from the same `site-set` events in order: the one that set the
 * site, so a bad address is skipped and clearing the site clears it. */
export function authorFrom(sets: readonly { readonly repo: string | undefined; readonly author?: unknown }[]): string | undefined {
  let author: string | undefined;
  for (const s of sets) {
    if (s.repo === undefined) author = undefined;
    else if (parseSite(s.repo) !== undefined) author = cleanAuthor(s.author);
  }
  return author;
}

/** The site from its events, already in `(at, id)` order: the last good `site-set` wins, and one with
 * no repo clears it. A bad address is skipped. */
export function siteFrom(repos: readonly (string | undefined)[]): Site | undefined {
  let site: Site | undefined;
  for (const r of repos) {
    if (r === undefined) site = undefined;
    else site = parseSite(r) ?? site;
  }
  return site;
}
