// Story W11 (ADR-0046, shell): cycle-in's only calls to GitHub, with the key saved on this device. A post
// and its photos go up as one commit: blobs, a tree, a commit, then the branch moves.
import type { Site } from "../core/site";
import { blobToBase64 } from "./images";
import { buildOf, type Build } from "../core/postbuild";

const API = "https://api.github.com";

export class GitHubRefused extends Error {
  constructor(readonly status: number) {
    super(`GitHub said ${String(status)}`);
  }
}

async function call(key: string, method: string, path: string, body?: unknown): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      method,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${key}`,
        "X-GitHub-Api-Version": "2022-11-28",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      cache: "no-store",
      referrerPolicy: "no-referrer",
    });
  } catch {
    throw new GitHubRefused(0);
  }
  if (!res.ok) throw new GitHubRefused(res.status);
  return res.json();
}

const field = (v: unknown, ...path: string[]): string => {
  let at: unknown = v;
  for (const k of path) at = typeof at === "object" && at !== null ? Reflect.get(at, k) : undefined;
  if (typeof at !== "string") throw new GitHubRefused(-1);
  return at;
};

/** A post's build: GitHub's runs for its commit. A site repo is public, so no key is sent. Undefined
 * when GitHub can't be asked, or has no run for it yet. */
export async function findBuild(site: Site, sha: string): Promise<Build | undefined> {
  try {
    const res = await fetch(`${API}${repoPath(site)}/actions/runs?head_sha=${encodeURIComponent(sha)}&per_page=10`, {
      headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
      cache: "no-store",
      referrerPolicy: "no-referrer",
    });
    return res.ok ? buildOf(await res.json()) : undefined;
  } catch {
    return undefined;
  }
}

const repoPath = (s: Site): string => `/repos/${encodeURIComponent(s.owner)}/${encodeURIComponent(s.repo)}`;

/** Whether the key reaches the site's repo. Resolves to the repo's name as GitHub has it. */
export async function checkKey(site: Site, key: string): Promise<string> {
  return field(await call(key, "GET", repoPath(site)), "full_name");
}

/** Story S2 (ADR-0058): whether the repo is private. Only a plain yes counts. */
export async function isPrivate(repo: Site, key: string): Promise<boolean> {
  const v = await call(key, "GET", repoPath(repo));
  return typeof v === "object" && v !== null && Reflect.get(v, "private") === true;
}

/** The files in a folder; none when the folder, or anything at all, isn't there yet. */
export async function listFolder(repo: Site, key: string, dir: string): Promise<{ name: string; sha: string }[]> {
  try {
    const v = await call(key, "GET", `${repoPath(repo)}/contents/${dir}`);
    const all: unknown[] = Array.isArray(v) ? v : [];
    return all.map((f) => ({ name: field(f, "name"), sha: field(f, "sha") }));
  } catch (e) {
    if (e instanceof GitHubRefused && e.status === 404) return [];
    throw e;
  }
}

/** A file's text, by its content's id. */
export async function readBlob(repo: Site, key: string, sha: string): Promise<string> {
  const b64 = field(await call(key, "GET", `${repoPath(repo)}/git/blobs/${encodeURIComponent(sha)}`), "content");
  return new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, "")), (c) => c.charCodeAt(0)));
}

/** Put one file up, over the one with `sha` if it's there. Works in a repo with nothing in it yet. */
export async function putFile(repo: Site, key: string, path: string, text: string, sha?: string): Promise<void> {
  await call(key, "PUT", `${repoPath(repo)}/contents/${path}`, {
    message: "Shared items from cycle-in",
    content: await blobToBase64(new Blob([text])),
    ...(sha !== undefined ? { sha } : {}),
  });
}

export interface PostFile {
  path: string;
  /** The post's text, or a photo. */
  content: string | Blob;
}

/** One commit on main with every file, made on top of main as it is now. Resolves to the commit. */
export async function commitFiles(site: Site, key: string, files: readonly PostFile[], message: string): Promise<string> {
  const r = repoPath(site);
  const tree = await Promise.all(
    files.map(async (f) => {
      const blob =
        typeof f.content === "string"
          ? await call(key, "POST", `${r}/git/blobs`, { content: f.content, encoding: "utf-8" })
          : await call(key, "POST", `${r}/git/blobs`, { content: await blobToBase64(f.content), encoding: "base64" });
      return { path: f.path, mode: "100644", type: "blob", sha: field(blob, "sha") };
    })
  );
  // Twice at most: once more if main moved while this was being made.
  for (let attempt = 0; ; attempt++) {
    const head = field(await call(key, "GET", `${r}/git/ref/heads/main`), "object", "sha");
    const base = field(await call(key, "GET", `${r}/git/commits/${head}`), "tree", "sha");
    const t = field(await call(key, "POST", `${r}/git/trees`, { base_tree: base, tree }), "sha");
    const c = field(await call(key, "POST", `${r}/git/commits`, { message, tree: t, parents: [head] }), "sha");
    try {
      await call(key, "PATCH", `${r}/git/refs/heads/main`, { sha: c, force: false });
      return c;
    } catch (e) {
      if (attempt > 0 || !(e instanceof GitHubRefused) || e.status !== 422) throw e;
    }
  }
}
