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

/** Why a sync didn't happen, in words for the person. Changes stay on the device until one does. */
export function syncTrouble(status: number | "public", repo: Site): string {
  const name = repoName(repo);
  if (status === "public") return `${name} is public, so nothing was sent. Make it private on GitHub, under ${repoUrl(repo)}/settings, then sync again.`;
  if (status === 0) return "Couldn't reach GitHub. What you do is kept here, and goes next time.";
  if (status === 401) return "GitHub didn't accept the key. It may have expired, or been deleted. Forget it below, and add a new one.";
  if (status === 403 || status === 404)
    return `The key can't reach ${name}. When you made it, was that repository chosen, with Contents set to Read and write? The organization's owner may still have to approve it, or let members write.`;
  if (status === 409 || status === 422) return "Something else changed at the same moment. Sync again.";
  return `GitHub said no (${String(status)}). Try again in a minute.`;
}
