# 2026-12-04 (1): C3 checked in the app, and PR'd

C3 ([previous entry](2026-11-22-2-c3-every-visit-records-its-time.md),
[ADR-0022](../adr/0022-a-visit-is-derived-from-the-events-already-logged.md)) was committed as a
WIP on `c3-visits` and pushed to `data` only, for checking on tenx. This is that check.

**tenx setup (first checkout of cycle-in here):**
- Cloned from tenx's `/data/git` mirror, with the `data`, `data-lan` and `origin` remotes.
- `main` fast-forwarded to GitHub's: 10 Renovate merges, through #48.
- tenx had no pnpm. It runs through mise without a global pin: `mise exec pnpm@12.25.1 -- pnpm …`.
- Playwright's browser was missing too: `pnpm exec playwright install --only-shell chromium`.

**Gates, on `c3-visits` rebased onto that `main`:** lint 0, `tsc -b` 0, 130 unit, 12 e2e (light
and dark), casts, docs hygiene.

**In the app** (dev server, Chromium on tenx):
- Add an item and open its page: one visit, marked OPENED, at 11:46 AM.
- Back to the board, reopen, reload: still one.
- Done: the same visit now reads 11:46 AM–11:47 AM.

The store held `item-added`, `impression-shown` (the board's own, as before C3), `item-started`
with `via: "opened"`, and `item-done`, which is what ADR-0022 says.

**Committed:** the WIP and its handoff note were folded into one commit, rebased onto `main`.
Pushed to GitHub with a PR, and to `data`, which needed a one-off force-push of `c3-visits`
because it held the WIP (Ryan, 2026-12-04).

## Next
1. Merge the C3 PR.
2. C4: a check-in's link becomes optional.
