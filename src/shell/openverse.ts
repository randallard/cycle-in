import type { Hit } from "../core/photosearch";
import { parseHits, searchUrl } from "../core/photosearch";

/** Story M3's photo search (shell): one Openverse request, anonymous, so no key sits in the public
 * site. Resolves to the usable results, or to what went wrong, in words for the person. */
export async function searchPhotos(query: string): Promise<{ hits: Hit[] } | { fail: string }> {
  const url = searchUrl(query);
  if (url === undefined) return { fail: "Type a word or two to search for." };
  let res: Response;
  try {
    res = await fetch(url, { headers: { Accept: "application/json" } });
  } catch {
    return { fail: "The search couldn't reach Openverse. Check the connection and try again." };
  }
  if (res.status === 429) return { fail: "Openverse has had a lot of searches from here. Try again in a minute." };
  if (!res.ok) return { fail: `Openverse didn't answer the search (${String(res.status)}). Try again in a minute.` };
  try {
    return { hits: parseHits(await res.json()) };
  } catch {
    return { fail: "Openverse's answer couldn't be read. Try again in a minute." };
  }
}
