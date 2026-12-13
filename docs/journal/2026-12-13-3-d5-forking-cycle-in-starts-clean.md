# 2026-12-13 (3): D5, forking cycle-in starts clean

Ryan, through the session coordinating today's work: D5 first, then C5. B2 is being built in
parallel on `b2-efforts` from another machine, so this entry doesn't touch PROGRESS. That session
adds the PROGRESS line once this PR merges.

**Before starting:** this machine's checkout was on the old `c3-visits` WIP branch, with local `main`
50 commits behind `origin/main` (`fa0d462`, #71). Nothing was uncommitted. The two WIP commits are
superseded by #53 and are already on `data`. Ryan OK'd switching to `main` and fast-forwarding, and
skipping a compliance review this time (the last one was 2026-11-01).

**Built:**
- `scripts/progress-check.ts` (`pnpm progress-check`), a step in CI's `ts fast gates` job, right
  after the casts check. It fails if any tracked file outside `src/` parses as JSON with
  `"format": "cycle-in-events"`, which is the event export. Test fixtures under `src/` are allowed.
  The e2e specs build bundles inline in TypeScript, so they aren't JSON and aren't matched.
  Checked both ways: it passes on 176 tracked files, and fails, naming the file, on a planted
  `cycle-in-events-2026-12-13.json`. Because it runs inside an existing required job, it gates merges
  without changing branch protection.
- `.gitignore` ignores `cycle-in-events-*.json` (Export events' default filename), so an export saved
  into a clone isn't picked up by `git add -A` in the first place.
- `docs/SETUP.md` now starts from **Fork**:
  - It explains why a fork starts empty: progress lives in IndexedDB, and each Pages site is its own
    origin.
  - The fork steps are `base`, then the optional defaults in `core/config.ts`, then Pages with the
    `DEPLOY_PAGES` variable. The old text pointed at a `deploy.yml` that no longer exists; deploy is a
    job in `ci.yml`.
  - New section on pulling in fixes, with GitHub's **Sync fork** or an `upstream` remote.
  - Prerequisites now say **Node ≥ 26** and **pnpm 12.29.0**, where they said 22.13 and 11.5.3.
  - **Corepack is gone from Node 25+**, so the old `corepack enable` steps don't work. SETUP now says
    `npm install -g pnpm@12.29.0`. There are new troubleshooting rows for this and for "a fork opened
    with someone's items".
- Walked through from a fresh worktree: install, lint, casts, progress-check, 160 unit tests, and
  build all passed. `docs-hygiene.py` is clean, apart from the standing "stance review due" warning.

**Seen, not changed:** pnpm installed as `@pnpm/exe` (here, through mise) adds itself to
`pnpm-lock.yaml`'s `packageManagerDependencies`, even with `--frozen-lockfile`. It was reverted and
not committed. It's a local-tooling quirk, but anyone installing pnpm the same way will see a dirty
lockfile after install.

## Next
1. Merge the D5 PR (auto-merge), then the B2 session adds the PROGRESS line.
2. C5: history shows each check-in as what it is (`ui/history.ts`), on its own branch. It waits for
   Ryan's local check before it's committed.
3. Rest of Epic D (D1 → D4, D6) after B2 and B1. Effort repos (D1) get the same no-progress check
   when they exist.
