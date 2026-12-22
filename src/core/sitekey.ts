// Story W11 (ADR-0046): a key to the site's repo, kept on this device only. Pure: what a key looks like,
// which site it's for, where to make one, and what GitHub's refusals mean.
import type { Site } from "./site";
import { pagesUrl } from "./site";

/** What's stored: the key, and the repo it was saved for, so a key never follows the site elsewhere. */
export interface SiteKey {
  repo: string;
  key: string;
}

const FINE = /^github_pat_[A-Za-z0-9_]{20,}$/;

export const repoName = (s: Site): string => `${s.owner}/${s.repo}`;

/** A pasted key: a fine-grained one, or why not. Classic keys can reach every repo, so they're refused. */
export function parseKey(text: string): { ok: true; key: string } | { ok: false; error: string } {
  const key = text.trim();
  if (key === "") return { ok: false, error: "Paste the key first." };
  if (/^(ghp|gho|ghu|ghs|ghr)_/.test(key))
    return { ok: false, error: "That's a classic key, which can change every repo you have. Make a fine-grained one with the link above." };
  if (!FINE.test(key)) return { ok: false, error: "That isn't a whole key. A fine-grained key starts with github_pat_ and is one long line." };
  return { ok: true, key };
}

function oneKey(v: unknown): SiteKey | undefined {
  if (typeof v !== "object" || v === null) return undefined;
  const repo: unknown = Reflect.get(v, "repo");
  const key: unknown = Reflect.get(v, "key");
  return typeof repo === "string" && typeof key === "string" && FINE.test(key) ? { repo, key } : undefined;
}

/** This device's keys, one per site (W20, ADR-0055). One stored before W20, as a single key, reads as
 * a list of one. */
export function parseStoredKeys(text: string | undefined): SiteKey[] {
  if (text === undefined) return [];
  try {
    const v: unknown = JSON.parse(text);
    const all: unknown[] = Array.isArray(v) ? v : [v];
    return all.flatMap((x) => oneKey(x) ?? []);
  } catch {
    return [];
  }
}

const sameRepo = (k: SiteKey, site: Site): boolean => k.repo.toLowerCase() === repoName(site).toLowerCase();

/** The key for this site, if one was saved for it. */
export function keyFor(stored: readonly SiteKey[], site: Site | undefined): string | undefined {
  return site !== undefined ? stored.find((k) => sameRepo(k, site))?.key : undefined;
}

/** The keys with this site's set to `key`, or taken off without one. */
export function withKey(stored: readonly SiteKey[], site: Site, key?: string): SiteKey[] {
  const rest = stored.filter((k) => !sameRepo(k, site));
  return key !== undefined ? [...rest, { repo: repoName(site), key }] : rest;
}

/** Whether cycle-in runs at the same address as the site's pages, where they'd share its storage and
 * could read a key (ADR-0053). */
export function sameAddress(appHref: string, site: Site): boolean {
  try {
    return new URL(appHref).hostname.toLowerCase() === new URL(pagesUrl(site)).hostname;
  } catch {
    return false;
  }
}

/** GitHub's page for a new fine-grained key, filled in as far as it allows. The repository can't be. */
export function newKeyUrl(site: Site, use: "posts" | "shared" = "posts"): string {
  const q = new URLSearchParams({
    name: `cycle-in to ${site.repo}`.slice(0, 40),
    description: `Lets cycle-in on one device ${use === "posts" ? "publish posts" : "sync shared items"} to ${repoName(site)}. Only that repository, Contents read and write.`,
    target_name: site.owner,
    expires_in: "90",
    contents: "write",
  });
  return `https://github.com/settings/personal-access-tokens/new?${q.toString()}`;
}

/** What a refusal from GitHub means, in words for the person. */
export function refusal(status: number, site: Site): string {
  if (status === 401) return "GitHub didn't accept the key. It may have expired, or been deleted. Add a new one, or publish it on GitHub yourself below.";
  if (status === 403 || status === 404)
    return `The key can't change ${repoName(site)}. When you made it, was that repository chosen, with Contents set to Read and write? On a shared site, the organization's owner also has to approve your key and let members write.`;
  if (status === 0) return "Couldn't reach GitHub. Check you're online, and try again.";
  return `GitHub said no (${String(status)}). Try again in a minute, or publish it on GitHub yourself below.`;
}
