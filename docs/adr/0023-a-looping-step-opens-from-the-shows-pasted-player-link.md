# ADR-0023: A looping step opens from the show's player link, pasted once and kept in the log
- Status: Accepted
- Date: 2026-12-06
- Deciders: Ryan (story C2, accepted 2026-11-22; the player link chosen 2026-12-06); built by Claude

## Context
Story C2 ([stories](../stories.md)): a time-option can open one step of its show already looping,
using branching-video's C1 link, `player.html?config=…&loop=1#<nodeId>` (branching-video
ADR-0039). Changing the step is an event in the log, not a rewrite.

cycle-in imports a show from its config file (ADR-0004), so it knows the show's steps but not
where the show is played: not the player page, and not the config URL that page loads. Three
ways to get the link were weighed on 2026-12-06:
- ask for the show's player link;
- assume the GitHub Pages site and `live/<slug>.json`;
- skip the player and use YouTube's own embed loop.

## Decision
- **The viewer pastes the show's player link once,** when marking a step "loop this" on the
  item's page. For example, `https://randallard.github.io/branching-video/player.html?config=live/cello.json`.
  The form fills in the link already kept for that item, so moving the loop to another step
  doesn't ask again.
- **Marking is an event,** `loop-step-set { itemId, nodeId, playerUrl }`, and
  `loop-step-cleared { itemId }` ends it. The reducer keeps the last one in `(at, id)` order as
  `ItemState.loop`. It ignores a `loop-step-set` whose step isn't one of the item's own steps, or
  whose link isn't a web address (ADR-0017). Import only checks an event's envelope, so a
  malformed payload is skipped rather than trusted.
- **The loop link is derived** by `loopLink` in `src/core/loop.ts`: the same page and query, with
  `loop=1` set once and the step as the hash. `startLink` gives it only for a step the item still
  has. Both are pure and property-tested: the page and query are kept, `loop` appears once, the
  hash is the step, re-aiming a loop link at another step stacks nothing, and a non-web link
  gives nothing.
- **Start opens the link in a new tab,** inside the click so it isn't blocked as a pop-up, and
  records the start as before (ADR-0022).
- Marking happens on an imported time-option's page, not in the import picker. The story asks for
  one or the other, and the item's page has the steps and the form already.

## Alternatives considered
- **Assume GitHub Pages and `live/<slug>.json`.** It needs no question, but it breaks for any
  show that isn't published under that exact name, or that's hosted from a fork.
- **YouTube's embed loop** (`youtube.com/embed/<id>?start=&end=&loop=1&playlist=<id>`). It needs no
  show link. But YouTube's loop restarts from 0:00, not the step's start, so it doesn't loop the
  section.
- **Store the player link on the import (`bvSource`).** `item-added` is a creation-time fact, and
  shows already imported would have no way to get one. A separate event keeps it an edit, like
  the step.

## Consequences
- The player link is per item, kept in the log, and synced and merged like every other event.
- An older cycle-in that sees `loop-step-set` counts it as an unknown kind and ignores it. Start
  there just records the start.
- If the player link stops working (a show is renamed or moved), Start still opens it, and the
  fix is to paste the new link with "loop this" again.
