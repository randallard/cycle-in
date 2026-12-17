# Stance review — 2026-12-16
- Reviewer: Claude (Opus 5.5), for Ryan, as gap 4 of the [2026-12-16 compliance review](../compliance/2026-12-16.md)
- Previous: [2026-10-31](2026-10-31-stance-review.md)

## Checked

1. **Every ADR read (0001–0043); promotion conditions.**
   - ADR-0001 (provable-lite, no Rust core): revisit on a safety-critical or data-integrity invariant,
     most likely from the sync model. Sync is still undecided. The core grew about 5,400 lines since
     10-31 (15 new modules); each has a test file with `fast-check` properties (`contrast.ts` through
     `backdrop.test.ts`). Backup import, the nearest thing to sync, has 10 properties. Nothing wants a
     proof over a property test. **Checked, unchanged.**
   - ADR-0005 (interval cadence, reminders, snooze): **still Proposed, five months on** (2026-07-17).
     The work it describes (stories B3 and B4) hasn't started.
   - ADR-0015 (one-day age gate): revisit if a compromise slips through a one-day window. None
     reached us (item 4). **Unchanged.** For context, cooldowns.dev reports GitHub made three days the
     Dependabot default in July 2026, and PyPI's April report shows 3 days. The template keeps one day
     for every language (ADR-1030 considered three and declined), so any change belongs in a template stance review.
   - ADR-0018 (every cast registered): revisit if the count outgrows one reading. `docs/any-registry.md`
     has 36 table lines. **Unchanged.**
   - ADR-0019 (axe): a keyboard-only walkthrough "when Phase 2 lands". Phase 2 hasn't. **Unchanged.**
   - ADR-0021 (pnpm 12): evaluate 13 in a stance review. Only **v13.0.0-alpha.0** exists (2026-12-11,
     pre-release: global virtual store and a `v13` lockfile by default; it drops `namedRegistries`,
     which we don't use). Source: https://github.com/pnpm/pnpm/releases, read 2026-12-16. **Not yet;
     next look at 13's first stable release.** Latest 12.x is 12.30.0 (2026-12-16); we're on 12.29.0,
     and Renovate brings it once the gate clears.
   - ADR-0025, ADR-0031, ADR-0032, ADR-0042, ADR-0043: conditions not met (no rename pain reported, no
     M5 photo sync, no theme complaint, no API served). **Unchanged.**
2. **"Not yet / revisit later" claims.**
   - ADR-0009's behaviour-analysing risk tool: still unwired. See finding 2.
   - ADR-0013's note that git-redundancy should pin its actions: **still 16 unpinned `uses:` lines**
     in `~/Development/git-redundancy/.github/workflows/`. Outside this repo; noted again.
   - **ADR-1010's exit triggers (TypeScript 7):** TS 7.0 shipped (7.0.2, 2026-07-08) and 7.1 is at RC
     (2026-12-04). typescript-eslint v8.76.0 (2026-12-14) supports `>=4.8.4 <6.1.0` and offers native
     backends only as `EXPERIMENTAL`. The first trigger is **not met**. The second, an oxlint + tsgolint
     trial, **hasn't been run**: oxlint's type-aware mode covers 60 of 62 rules and calls itself
     "very close" to complete. Sources: https://typescript-eslint.io/users/dependency-versions/,
     https://github.com/typescript-eslint/typescript-eslint/releases,
     https://oxc.rs/docs/guide/usage/linter/type-aware.html, read 2026-12-16.
3. **Config against pnpm's current baseline** (https://pnpm.io/supply-chain-security, read
   2026-12-16): `allowBuilds`, `strictDepBuilds`, `blockExoticSubdeps`, `minimumReleaseAge: 1440`,
   `trustPolicy: no-downgrade` are all set explicitly (`pnpm-workspace.yaml`).
   `minimumReleaseAgeStrict` defaults on because the age is set explicitly; `trustLockfile` defaults
   off. 12.29 and 12.30 extend `allowBuilds` to `crate:` and `binding.gyp` cases we don't have.
   **Checked, unchanged.**
4. **Advisories.** `pnpm audit`: no known vulnerabilities (298 packages); `audit signatures`: all 298
   verified. CI's OSV job is green on `main` (`95fa68d`). Incidents since 10-31: the npm campaigns of
   November (PolinRider, @ethersphere/bee-js, WPPConnect, the Ethereum-loader set, wfx-loot) name no
   package in our lockfile. **ChainDrop** (August) began at keyv's maintainer account, and keyv is
   in our tree: OSV's `MAL-2026-11524` lists keyv **6.0.0**, and we lock **5.6.0** (published
   2026-01-21, no OSV record). **Not exposed.**
5. **Rigor tier.** As item 1: provable-lite still fits. **Unchanged.**
6. **Template drift.** The `template` remote the last review added isn't in this checkout (remotes
   don't travel between clones). Inherited ADRs: 1000–1025 identical; **1026–1035** (the Python
   standard, 2026-12-16) are copied in on this branch, with the language-neutral ladder sentence from
   ADR-1034 added to `project-conventions`.
7. **Last review's deferrals.** IndexedDB ADR: done (ADR-0020). pnpm 12: done (ADR-0021, 10-31). The
   risk tool: its trigger was "a compromise reaches a dependency we use within the gate". ChainDrop
   reached a package we use, though not a version we use. See finding 2.
8. **Package-manager majors.** As ADR-0021 above: pnpm 13 is alpha only.
9. **HTTP API standard.** No `.spectral/api-standards.lock`: n/a. ADR-0043 (on this branch) records
   that cycle-in serves no API.

## Findings

1. **ADR-0005 has been Proposed for five months.** A Proposed ADR that nothing is waiting on reads as
   a decision to a newcomer. Either accept it when B3 and B4 start, or mark it Deprecated with a note
   that the stories will decide afresh.
2. **The risk-tool deferral's trigger half-fired.** ChainDrop compromised a package in our tree (keyv)
   in a major we don't use. The one-day gate and the version range both held, so this is evidence the
   current defences work, not that they failed. Still, it was closer than "no compromise reached us".
3. **TypeScript 7's second exit trigger is now testable.** An oxlint + tsgolint trial is possible and
   hasn't been done. It's a template question (ADR-1010), best run once in one repo and reported.
4. **A dead pnpm setting, found by cycle-in-site's review the same day:** `onlyBuiltDependencies: []`
   sat beside the real `allowBuilds` block. pnpm 11 removed the key, pnpm 12 ignores it without a
   warning, and pnpm 13 fails the install on it. **Removed on this branch**; a locked install passes
   with the lockfile unchanged.
5. Nothing else is stale.

## Actions

- **Done on this branch:** ADRs 1026–1035 copied in; ADR-0043 (no HTTP API of our own).
- **Proposed, waiting on Ryan** (a stance change is his call):
  - ADR-0005: keep it Proposed until B3/B4 start (record that here), or mark it Deprecated.
  - The risk tool: keep it deferred (the defences held), or trial Socket's free GitHub app on cycle-in
    for a month. If kept deferred, the next look stays "a compromise reaches a version range we use".
  - TS 7: run the oxlint + tsgolint trial in one repo, as input to the template's first stance review.
- **Noted for elsewhere:** git-redundancy's unpinned actions (ADR-0013's consequence); the three-day
  cooldown question for the template stance review.
- **Next review due:** 2027-01-15.
