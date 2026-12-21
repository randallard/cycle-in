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

/** Story W20 (ADR-0055): the slot of a `site-set` with none, your first site. */
export const FIRST_SLOT = "first";
const SLOT = /^[a-z0-9-]{1,40}$/;

/** One of your sites, with your name for posts on it (ADR-0054). */
export interface SiteEntry {
  readonly slot: string;
  readonly site: Site;
  readonly author?: string;
}

/** Your sites from their `site-set` events, in `(at, id)` order (ADR-0055): per slot, the last good
 * one wins and one with no address removes it; a bad address or slot is skipped. Listed in the order
 * they were first added. */
export function sitesFrom(sets: readonly { readonly repo: unknown; readonly author?: unknown; readonly slot?: unknown }[]): SiteEntry[] {
  const bySlot = new Map<string, SiteEntry>();
  for (const s of sets) {
    const slot = s.slot === undefined ? FIRST_SLOT : typeof s.slot === "string" && SLOT.test(s.slot) ? s.slot : undefined;
    if (slot === undefined) continue;
    if (s.repo === undefined) {
      bySlot.delete(slot);
      continue;
    }
    const site = typeof s.repo === "string" ? parseSite(s.repo) : undefined;
    if (site === undefined) continue;
    const author = cleanAuthor(s.author);
    // A Map keeps first-insertion order, so changing a site's address keeps its place.
    bySlot.set(slot, { slot, site, ...(author !== undefined ? { author } : {}) });
  }
  return [...bySlot.values()];
}

/** The same repo, whatever the letter case GitHub was given. */
export const sameSite = (a: Site, b: Site): boolean =>
  a.owner.toLowerCase() === b.owner.toLowerCase() && a.repo.toLowerCase() === b.repo.toLowerCase();

/** The site a post went to (ADR-0055): the one it recorded, else your first. */
export function siteOfPost(post: { readonly site?: string }, sites: readonly SiteEntry[]): SiteEntry | undefined {
  const recorded = post.site !== undefined ? parseSite(post.site) : undefined;
  if (recorded === undefined) return sites[0];
  return sites.find((s) => sameSite(s.site, recorded)) ?? { slot: "", site: recorded };
}

/** A slot no site has, for adding another. */
export function newSlot(sites: readonly SiteEntry[]): string {
  for (let n = 2; ; n++) if (!sites.some((s) => s.slot === `site-${String(n)}`)) return `site-${String(n)}`;
}
