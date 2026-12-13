/** Story C2: a time-option that opens one step of its show already looping (branching-video's
 * C1, `player.html?config=…&loop=1#<nodeId>`).
 *
 * cycle-in imports a show from its config file, so it never learns where that show is played.
 * The viewer pastes the show's player link once (ADR-0023), and the loop link is built from it
 * here: the same page and query, with `loop=1` set and the step as the hash. */

import { isWebLink } from "./checkin";
import type { ItemState } from "./types";

/** The link that opens `nodeId` looping, from the show's player link. Undefined when the player
 * link isn't a web address (ADR-0017's rule for any link cycle-in renders). */
export function loopLink(playerUrl: string, nodeId: string): string | undefined {
  const raw = playerUrl.trim();
  if (!isWebLink(raw) || nodeId === "") return undefined;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return undefined;
  }
  url.searchParams.set("loop", "1");
  url.hash = nodeId;
  return url.toString();
}

/** The loop link to open when this time-option starts, if it loops a step it still has. */
export function startLink(item: ItemState): string | undefined {
  const loop = item.loop;
  if (loop === undefined) return undefined;
  const steps = item.bvSource?.steps ?? [];
  if (!steps.some((s) => s.nodeId === loop.nodeId)) return undefined;
  return loopLink(loop.playerUrl, loop.nodeId);
}
