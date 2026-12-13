# 2026-12-06 (1): C2 built, a looping step as a cycle-in task

Branch `c2-loop-step`, off `main` at `1ccecc8` (docs PR #56 merged). Not committed yet: Ryan checks it in the app
first. The decision is [ADR-0023](../adr/0023-a-looping-step-opens-from-the-shows-pasted-player-link.md).

## The question that came first
cycle-in imports a show from its config file, so it can't build a link to the player on its own:
it doesn't know where the show is played. Ryan chose to paste the show's player link once, over
assuming GitHub Pages `live/<slug>.json` or YouTube's own embed loop. YouTube's loop restarts at
0:00, not at the step's start, so it can't loop a section.

## Done, test first
- **Core:**
  - New events `loop-step-set { itemId, nodeId, playerUrl }` and `loop-step-cleared`, and
    `ItemState.loop`.
  - The reducer drops a step the item doesn't have, a link that isn't http(s), and a malformed
    payload.
  - `src/core/loop.ts` holds `loopLink` and `startLink`. 8 new tests in `loop.test.ts`: 3
    properties of the link, 2 properties of the reducer (the last valid edit wins, whatever order
    events arrive in, and a loop always names one of the item's own steps), and 3 examples.
- **UI** (`src/ui/app.ts`):
  - The item page's steps panel has "loop this" on each step. It opens a player-link form,
    prefilled with the link already kept.
  - The looping step shows "⟲ looping", the panel says "Start opens … on a loop", and there's a
    "Stop looping" button.
  - The board's step chip gains "⟲ <step>".
  - Start opens the loop link in a new tab, from inside the click.
- **e2e:**
  - `loop.e2e.ts` imports a bundle with a two-step show. A `javascript:` link is refused with the
    form left open. Start's new tab has exactly
    `…player.html?config=live%2Fcello.json&loop=1#chorus`. Moving the loop keeps the link, and
    Stop looping makes Start open nothing.
  - A new axe check (`a11y.e2e.ts`) covers the steps panel with a loop set and the form open. It
    caught that the button's accessible name didn't contain its visible text, now "loop this step:
    <title>".
- **Gates (local):** 147 unit tests, tsc, eslint with 0 warnings, casts (the test's one cast is
  registered), docs hygiene, and 18 e2e passing on three runs in a row. pnpm can't take its store
  lock in the sandbox, so the tools ran from `node_modules/.bin`.

## Not yet done
- **Run in the app.** Ryan's cycle-in dev server wasn't up, so it hasn't been clicked through in a
  real browser yet. That's the next check, with a real show's player link (the Big Buck Bunny
  link on Pages works:
  `https://randallard.github.io/branching-video/player.html?config=live/big-buck-bunny.json`).

## Next
1. Ryan starts the dev server and walks it: import a show, "loop this" on a step, paste the
   player link, Start, and see the step looping in the new tab.
2. Commit, push, PR. Auto-merge is only on for Renovate's PRs.
3. C5 (history shows each check-in as what it is) is the last of Epic C.
