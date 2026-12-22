// Story S2 part 2 (ADR-0058, shell): one sync with the private repo. Read what others added, then put this
// device's own file up if it changed.
import { SHARED_DIR, parseSharedFile } from "../core/sharesync";
import type { Site } from "../core/site";
import { isPrivate, listFolder, putFile, readBlob } from "./github";

export class RepoIsPublic extends Error {}

/** The id git gives a file's content, to tell whether what's there is already this. */
async function blobSha(text: string): Promise<string> {
  const body = new TextEncoder().encode(text);
  const head = new TextEncoder().encode(`blob ${String(body.length)}\0`);
  const all = new Uint8Array(head.length + body.length);
  all.set(head);
  all.set(body, head.length);
  const sum = new Uint8Array(await crypto.subtle.digest("SHA-1", all));
  return [...sum].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** `seen` remembers the files already read, by content, so an unchanged one isn't read again. `mine`
 * is asked for after `arrived`, and gives this device's file, or undefined when it has nothing to say. */
export async function syncShared(
  repo: Site,
  key: string,
  file: string,
  seen: Set<string>,
  arrived: (facts: unknown[]) => Promise<void>,
  mine: () => string | undefined
): Promise<void> {
  // Before anything is sent, every time: a repo can be made public after it was set up.
  if (!(await isPrivate(repo, key))) throw new RepoIsPublic();
  const files = await listFolder(repo, key, SHARED_DIR);
  for (const f of files) {
    if (f.name === file || !f.name.endsWith(".json") || seen.has(f.sha)) continue;
    await arrived(parseSharedFile(await readBlob(repo, key, f.sha)));
    seen.add(f.sha);
  }
  const text = mine();
  const there = files.find((f) => f.name === file)?.sha;
  if (text === undefined || there === (await blobSha(text))) return;
  await putFile(repo, key, `${SHARED_DIR}/${file}`, text, there);
}
