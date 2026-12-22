// Story S2 part 2 (ADR-0058): where shared items sync, and the file each device keeps there. Pure.
import { cleanAuthor, parseSite, repoUrl, type Site } from "./site";
import { repoName } from "./sitekey";
import type { Person, SharedEvent } from "./shared";

/** The folder in the private repo that holds one file per device. */
export const SHARED_DIR = "shared";
const FORMAT = "cycle-in-shared";

/** The private repo your shared items go through, and who you are to the others in it. */
export interface Sharing {
  repo: Site;
  me: Person;
}

/** The last `sharing-set` that's well formed; one without a repo ends it. */
export function sharingFrom(sets: readonly { readonly repo?: unknown; readonly person?: unknown; readonly name?: unknown }[]): Sharing | undefined {
  let now: Sharing | undefined;
  for (const s of sets) {
    if (s.repo === undefined) {
      now = undefined;
      continue;
    }
    const repo = typeof s.repo === "string" ? parseSite(s.repo) : undefined;
    const name = cleanAuthor(s.name);
    if (repo !== undefined && name !== undefined && typeof s.person === "string" && s.person !== "") now = { repo, me: { id: s.person, name } };
  }
  return now;
}

/** This device's own file. Only this device writes it, so two never collide. */
export const deviceFile = (device: string): string => `${device.replace(/[^A-Za-z0-9-]/g, "")}.json`;

/** One fact a line, so each sync's commit shows just what was added. */
export function sharedFileText(events: readonly SharedEvent[]): string {
  return `{"format":"${FORMAT}","version":1,"events":[\n${events.map((e) => JSON.stringify(e)).join(",\n")}\n]}\n`;
}

/** The facts in someone's file, unchecked (`receive` checks each one); none if it isn't such a file. */
export function parseSharedFile(text: string): unknown[] {
  try {
    const v: unknown = JSON.parse(text);
    if (typeof v !== "object" || v === null || Reflect.get(v, "format") !== FORMAT) return [];
    const events: unknown = Reflect.get(v, "events");
    return Array.isArray(events) ? events : [];
  } catch {
    return [];
  }
}

/** GitHub's page for a new private repo. */
export const NEW_PRIVATE_REPO_URL = "https://github.com/new?visibility=private&name=our-shared-items";

/** cycle-in's address with the private repo to share through; only its name, which opens nothing. */
export function shareUrl(appBase: string, repo: Site): string {
  const u = new URL(appBase);
  u.search = `?share=${encodeURIComponent(repoName(repo))}`;
  u.hash = "";
  return u.href;
}

/** The private repo a share link names, from the address's query, or undefined. */
export function shareFrom(search: string): Site | undefined {
  const v = new URLSearchParams(search).get("share");
  return v === null ? undefined : parseSite(`https://github.com/${v}`);
}

/** The message that invites someone to share items. */
export function shareMessage(appBase: string, repo: Site): string {
  return [
    "I'd like to share some of what I keep up with in cycle-in with you, privately. When either of us does one, it's done for both.",
    "",
    `1. If you aren't in "${repo.owner}" on GitHub yet, watch for an email from GitHub inviting you, and press Join. If you don't have a GitHub account, it helps you make one (free).`,
    "",
    "2. Then open this link on your phone. It opens cycle-in at Sharing, with our private repo filled in:",
    shareUrl(appBase, repo),
    "",
    "3. Put in your name, then make your key: the page comes filled in, so choose our repo, press Generate token, copy it, and paste it back.",
    "",
    "4. Tell me when you've made it. I have to approve it on GitHub before it works.",
  ].join("\n");
}

/** Why a sync didn't happen, in words for the person. Changes stay on the device until one does. */
export function syncTrouble(status: number | "public", repo: Site): string {
  const name = repoName(repo);
  if (status === "public") return `${name} is public, so nothing was sent. Make it private on GitHub, under ${repoUrl(repo)}/settings, then sync again.`;
  if (status === 0) return "Couldn't reach GitHub. What you do is kept here, and goes next time.";
  if (status === 401) return "GitHub didn't accept the key. It may have expired, or been deleted. Forget it below, and add a new one.";
  if (status === 403 || status === 404)
    return `The key can't reach ${name} yet. If you're not the organization's owner, they have to approve it first, and let members write. It's kept here, so just sync again once they have. If it's still refused, check that the key was made for that repository, with Contents set to Read and write.`;
  if (status === 409 || status === 422) return "Something else changed at the same moment. Sync again.";
  return `GitHub said no (${String(status)}). Try again in a minute.`;
}
