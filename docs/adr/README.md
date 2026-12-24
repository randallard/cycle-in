# Architecture Decision Records (ADRs)

This directory records the significant decisions for **cycle-in**, one file per decision, with
the context and consequences — so the *why* survives, not just the *what*. Same form and
conventions as the companion [git-redundancy](https://github.com/randallard/git-redundancy),
[home-fleet](https://github.com/randallard/home-fleet), and
[branching-video](https://github.com/randallard/branching-video) projects' ADRs.

## What this is

The recognized practice is the **ADR — Architecture Decision Record** (Michael Nygard, 2011),
commonly written with the **MADR** (Markdown Any Decision Records) template. We use a
MADR-lite form below.

## Conventions

- Files: `NNNN-kebab-title.md`, zero-padded, monotonically increasing.
- **Two number ranges.** `0001`–`0999` are this project's own decisions. **`1000` and up ("1NNN")
  are inherited standards ADRs** from `cr-ci-cd-rust-typescript-template`
  ([ADR-1000](1000-template-standards-adrs-are-inherited.md)). The same number means the same
  decision in every project built from the template. Copied in, never edited here; a deviation is
  a project ADR that cites the 1NNN it departs from.
- Status values: `Proposed` · `Accepted` · `Superseded` · `Deprecated`.

### One decision per file

An ADR records **one** decision. A numbered list of decisions means you've written a policy
document, not an ADR — split it.

The test: **if you can't supersede one part of it, it's too big.** ADR-0002 is the cautionary
example: it bundled ten decisions, so no single one could ever be superseded, and when the
stance moved the only available move was editing it in place. That's how bloat quietly
destroys immutability — the two aren't separate failures, the first causes the second. It was
split into ADR-0006 … 0013 on 2026-07-18.

### Immutable in substance

To change a decision, write a *new* ADR that supersedes the old one and flip the old one's
status to `Superseded by ADR-XXXX`. Don't rewrite history.

| Part of the file | Mutable? |
|---|---|
| The `- Status:` line | ✅ that's what it's for |
| The index table below | ✅ it's an index |
| Typo / broken-link fixes | ✅ |
| `## Context`, `## Decision`, `## Consequences` | ❌ **frozen once Accepted** |
| Adding a new decision to an existing ADR | ❌ **write a new ADR** |
| "Amended on `<date>`" blocks | ❌ that's an edit wearing a hat |

If you're writing "amended" inside an accepted ADR, stop — what you have is a new decision, and
it deserves its own number and a supersession link.

When superseding, say in the new ADR's Context **why the old reasoning stopped holding**.
That's the valuable part, and it's exactly what an in-place edit destroys.

## Template

```markdown
# ADR-NNNN: <title>
- Status: Proposed | Accepted | Superseded by ADR-XXXX
- Date: YYYY-MM-DD
- Deciders: <names>

## Context
<forces at play, constraints, what makes this non-obvious>

## Decision
<what we chose, stated plainly>

## Consequences
<results, good and bad; what this commits us to>
```

## Index

| ADR | Title | Status |
|-----|-------|--------|
| [0000](0000-record-architecture-decisions.md) | Record architecture decisions (use ADRs) | Accepted |
| [0001](0001-provable-lite-strict-ts-and-property-tests-no-rust-core.md) | Provable-lite — strict TypeScript + property tests, no Rust/WASM core | Accepted |
| [0002](0002-npm-supply-chain-discipline.md) | npm-ecosystem supply-chain discipline | Superseded by 0006–0013 |
| [0003](0003-append-only-event-log-core.md) | Append-only event log core, calendar-period cadences, category-balanced selection | Accepted; storage paragraph superseded by 0020 |
| [0004](0004-branching-video-import-time-options-steps-check-ins.md) | Branching-video import — time-options, step sequences, and check-ins | Accepted; amended block → 0016, 0017 |
| [0005](0005-interval-cadence-foreground-reminders-snooze.md) | Interval/session cadence, foreground reminders, and snooze (amends ADR-0003) | Proposed |
| [0006](0006-block-install-time-scripts.md) | Block install-time script execution | Accepted |
| [0007](0007-pin-exact-versions-restrict-registry.md) | Pin exact versions and restrict the registry | Accepted |
| [0008](0008-age-gate-dependency-admission.md) | Age-gate dependency admission at the package manager, not just the update bot | Superseded by 0015 |
| [0009](0009-ci-vulnerability-scanning.md) | CI vulnerability scanning — two advisory sources plus signature verification | Accepted |
| [0010](0010-sbom-via-syft.md) | SBOM via Syft (an Action), not an npm package | Accepted |
| [0011](0011-license-allowlist.md) | License allowlist for transitive dependencies | Accepted |
| [0012](0012-protect-tooling-installed-beside-the-repo.md) | Tooling installed beside the repo passes `--ignore-scripts` explicitly | Accepted |
| [0013](0013-pin-actions-to-commit-shas.md) | Pin third-party GitHub Actions to full commit SHAs | Accepted |
| [0014](0014-dual-license-mit-or-apache-2-0.md) | Dual-license MIT OR Apache-2.0, replacing MIT-only | Accepted |
| [0015](0015-one-day-age-gate.md) | The age gate is one day, not fourteen | Accepted |
| [0016](0016-an-import-with-no-steps-keeps-its-video-provenance.md) | A branching-video import with no steps chosen still records where it came from | Accepted |
| [0017](0017-check-in-links-are-web-addresses-at-capture-and-render.md) | Check-in links must be web addresses, checked at capture and at render | Accepted |
| [0018](0018-every-cast-is-registered.md) | Every `any` and type assertion is registered, with its reason, and CI checks it | Accepted |
| [0019](0019-accessibility-checks-with-axe.md) | Accessibility is checked with axe against every view, in light and dark, in CI | Accepted |
| [0020](0020-indexeddb-is-the-store-ahead-of-the-sync-decision.md) | IndexedDB is the event store now, ahead of the sync decision | Accepted |
| [0021](0021-move-to-pnpm-12.md) | Move to pnpm 12, with the lockfile regenerated in its own change | Accepted |
| [0022](0022-a-visit-is-derived-from-the-events-already-logged.md) | A visit is derived from the events already logged, and opening an item's page starts one once a day | Accepted |
| [0023](0023-a-looping-step-opens-from-the-shows-pasted-player-link.md) | A looping step opens from the show's player link, pasted once and kept in the log | Accepted |
| [0024](0024-the-quickstart-writes-only-what-the-add-form-and-c2-already-write.md) | The QuickStart writes only what the add form and C2 already write | Superseded by 0041 |
| [0025](0025-efforts-are-category-names-with-a-parent-and-a-label.md) | Efforts are category names with a parent and a label, not a new tree | Accepted |
| [0026](0026-a-due-date-is-part-of-a-one-off-cadence.md) | A due date is part of a one-off's cadence, not a new event | Accepted |
| [0027](0027-a-dated-one-off-comes-to-the-top-its-own-number-of-days-ahead.md) | A dated one-off comes to the top its own number of days ahead (three by default), and is marked overdue after | Accepted |
| [0028](0028-a-done-logs-time-five-minutes-unless-chosen-or-already-logged.md) | A Done logs time: five minutes, or what the menu chooses, unless time is already logged that day | Superseded by 0045 and 0066 (in part) |
| [0029](0029-a-corrected-entry-shows-its-old-value-in-the-items-log.md) | A corrected or removed entry shows its old value wherever entries are listed | Accepted |
| [0030](0030-undo-a-done-retracts-what-it-wrote-from-the-status-line.md) | Undo a Done retracts exactly what the Done wrote, from the status line | Superseded in part by [0047](0047-a-done-can-be-removed-from-history-after-the-fact.md) |
| [0031](0031-photos-live-in-their-own-indexeddb-database.md) | Photos live in their own IndexedDB database, outside the event log, the bundle and the repo | Accepted |
| [0032](0032-frosted-panels-are-as-clear-as-the-photo-allows-at-aa.md) | Frosted panels stay see-through, and the photo behind them is dimmed or lifted just enough for text at WCAG AA | Accepted |
| [0033](0033-the-master-log-lists-item-events-from-the-live-event-log.md) | The master log lists item events from the live event log, so an undone Done leaves no row | Accepted |
| [0034](0034-the-master-log-shows-each-item-change-as-its-own-row.md) | The master log shows each item change as its own row, with no collapsing | Accepted |
| [0035](0035-the-public-site-is-its-own-repo-from-a-template-written-with-no-token.md) | The public site is its own repo from a template, written to with no token | Superseded by 0046 (in part) |
| [0041](0041-the-quickstart-writes-only-events-another-screen-already-writes.md) | The QuickStart writes only events another screen already writes (supersedes 0024) | Superseded in part by [0048](0048-an-item-with-no-category-chosen-goes-in-general.md) |
| [0042](0042-a-post-is-recorded-when-you-say-its-committed.md) | A post is recorded when you say it's committed | Superseded by 0046 (in part) |
| [0043](0043-no-http-api-of-our-own-outside-services-are-consumed-only.md) | No HTTP API of our own; outside services are only consumed | Accepted |
| [0044](0044-e2e-also-runs-as-an-android-phone.md) | The e2e suite also runs as an Android phone (Pixel 7), with GPU compositing | Accepted |
| [0045](0045-a-plain-done-after-start-logs-the-time-since-it.md) | A plain Done after Start logs the time since it | Accepted |
| [0046](0046-publish-in-one-tap-with-an-optional-key-scoped-to-the-site-repo.md) | Publish in one tap with an optional key scoped to the site repo; without one, one share sheet | Accepted |
| [0047](0047-a-done-can-be-removed-from-history-after-the-fact.md) | A Done can be removed from History after the fact, with a step to confirm | Accepted |
| [0048](0048-an-item-with-no-category-chosen-goes-in-general.md) | An item with no category chosen goes in General, an ordinary category | Superseded by 0065 (in part) |
| [0047](0047-a-done-can-be-removed-from-history-after-the-fact.md) | A Done can be removed from History after the fact, with a step to confirm | Superseded in part by [0070](0070-the-entries-gear-turns-on-fix-entries.md) |
| [0048](0048-an-item-with-no-category-chosen-goes-in-general.md) | An item with no category chosen goes in General, an ordinary category | Accepted |
| [0049](0049-a-post-can-be-about-a-category.md) | A post can be about a category, when its time was logged on one | Accepted |
| [0050](0050-an-unfinished-post-is-kept-on-this-device-only.md) | An unfinished post is kept on this device, until it's published or cancelled | Accepted |
| [0051](0051-a-saved-post-is-in-the-log-and-its-photos-in-the-photos-backup.md) | A saved post is in the log, and its photos in the photos backup | Accepted |
| [0052](0052-the-page-carries-a-content-security-policy.md) | The page carries a content security policy | Accepted |
| [0053](0053-cycle-in-moves-to-an-address-of-its-own.md) | cycle-in moves to an address of its own | Accepted |
| [0054](0054-your-name-for-posts-rides-on-the-site-set-event.md) | Your name for posts rides on the `site-set` event | Accepted |
| [0055](0055-more-than-one-site-each-in-a-slot-of-the-site-set-event.md) | More than one site, each in a slot of the `site-set` event | Accepted |
| [0056](0056-a-shared-site-lives-in-an-organization.md) | A shared site lives in an organization | Accepted |
| [0057](0057-a-partner-joins-a-shared-site-from-a-link.md) | A partner joins a shared site from a link | Accepted |
| [0058](0058-shared-items-sync-through-a-private-repo.md) | Shared items sync through a private repo | Accepted |
| [0059](0059-a-shared-item-is-done-for-everyone-who-has-it.md) | A shared item is done for everyone who has it | Superseded by 0060 and 0063 (in part) |
| [0060](0060-a-category-can-be-shared-as-a-whole.md) | A category can be shared as a whole | Accepted |
| [0061](0061-a-list-is-handed-over-in-a-link.md) | A list is handed over in a link | Superseded by 0063 (in part) |
| [0062](0062-a-weekly-item-can-have-days.md) | A weekly item can have days | Accepted |
| [0063](0063-an-items-how-to-goes-with-it.md) | An item's how-to goes with it | Accepted |
| [0064](0064-the-quickstart-adds-each-thing-as-its-said.md) | The QuickStart adds each thing as it's said | Accepted |
| [0065](0065-the-quickstart-asks-what-you-do-not-for-a-skill.md) | The QuickStart asks what you do, not for a skill | Accepted |
| [0066](0066-how-long-a-done-took-is-chosen-after-it.md) | How long a Done took is chosen after it | Accepted |
| [0067](0067-the-board-is-what-to-do-first-then-your-time.md) | The board is what to do first, then your time | Accepted |
| [0068](0068-an-effort-links-to-its-research.md) | An effort links to its research, and research starts from the effort | Accepted |
| [0070](0070-the-entries-gear-turns-on-fix-entries.md) | The Entries gear turns on Fix entries, which edits or removes any entry from History | Accepted |
| [0071](0071-an-items-page-logs-time-and-notes-with-one-form.md) | An item's page logs time and notes with one form | Accepted |
| [0080](0080-whats-private-is-marked-in-the-log-and-covers-what-goes-with-it.md) | What's private is marked in the log, and a mark covers everything that goes with it | Accepted |
| [0081](0081-demo-mode-filters-the-log-before-anything-reads-it.md) | Demo mode filters the log before anything reads it | Accepted |
| [1000](1000-template-standards-adrs-are-inherited.md) | Template standards ADRs are inherited, numbered 1000 and up | Accepted |
| [1001](1001-project-conventions-is-the-canonical-standard.md) | project-conventions is the canonical provable-code standard | Accepted |
| [1002](1002-provable-is-a-four-rung-ladder.md) | "Provable" means a four-rung ladder, and a project claims only the rungs CI enforces | Accepted |
| [1003](1003-provable-plus-tier-verus-for-named-invariants.md) | Opt-in provable+ tier: Verus for named invariants, with a human-reviewed spec | Accepted |
| [1004](1004-kani-job-fails-without-harnesses.md) | The Kani CI job fails when there are no proof harnesses | Accepted |
| [1005](1005-every-ci-job-has-a-timeout.md) | Every CI job has a timeout: 30 minutes for proofs, 15 for the rest | Accepted |
| [1006](1006-cargo-runs-locked-in-ci.md) | Cargo runs with `--locked` in CI | Accepted |
| [1007](1007-one-day-crate-cooldown-via-cargo-min-publish-age.md) | New crate versions wait one day, via Cargo's native `min-publish-age` | Accepted |
| [1008](1008-build-scripts-are-the-rust-attack-surface.md) | Build scripts and proc-macros are treated as the Rust attack surface | Accepted |
| [1009](1009-miri-runs-without-secrets-or-shared-target-cache.md) | Miri runs without secrets and without a shared `target/` cache | Accepted |
| [1010](1010-typescript-stays-on-6-until-the-lint-gate-supports-7.md) | TypeScript stays on 6.x until the type-aware lint gate supports 7 | Accepted |
| [1011](1011-typescript-strictness-bar.md) | The TypeScript strictness bar matches what the repos already run | Accepted |
| [1012](1012-strictness-extras-offered-at-project-start.md) | Engineering-Strategy's TS extras are offered as an opt-in at every project start | Accepted |
| [1013](1013-node-24-lts-in-ci.md) | CI runs Node 24 LTS | Superseded by [ADR-1020](1020-ci-runs-the-active-lts-and-the-engines-floor-trails-it.md) |
| [1014](1014-npm-trusted-publishing-hygiene.md) | npm trusted publishing: bind by repository ID, never from comment- or fork-triggered workflows | Accepted |
| [1015](1015-logic-beyond-provable-lite-moves-to-a-rust-core.md) | UI logic that needs more than provable-lite moves into a Rust core compiled to WASM | Accepted |
| [1016](1016-pnpm-supply-chain-settings-stay-explicit.md) | pnpm supply-chain settings stay explicit, and major pnpm bumps are evaluated first | Accepted |
| [1017](1017-state-is-managed-facts-managed-position-derived-values.md) | State is managed facts, managed position and derived values, and a screen's transitions go through one pure, property-tested reducer | Accepted |
| [1018](1018-osv-scanner-reads-the-whole-lockfile.md) | OSV-Scanner is at least v2.7.0, and a scan is read by its package count, not just its verdict | Accepted |
| [1019](1019-http-apis-lint-against-a-vendored-api-standards-ruleset.md) | HTTP APIs are linted in CI against a vendored, pinned api-standards ruleset | Accepted |
| [1020](1020-ci-runs-the-active-lts-and-the-engines-floor-trails-it.md) | CI runs the Active LTS (Node 26); the engines floor stays one LTS behind (24) | Superseded by [ADR-1022](1022-ci-the-engines-floor-and-types-node-share-the-active-lts.md) |
| [1021](1021-projects-start-with-a-renovate-config.md) | Projects start with a Renovate config that encodes the standards it could break | Accepted |
| [1022](1022-ci-the-engines-floor-and-types-node-share-the-active-lts.md) | CI, the engines floor and `@types/node` all follow the Active LTS (Node 26) | Accepted |
| [1023](1023-routine-renovate-updates-merge-themselves.md) | Routine Renovate updates merge themselves once CI passes; majors stay manual | Accepted |
| [1024](1024-the-template-ships-an-explicit-deny-toml.md) | The template ships an explicit `deny.toml`, and unmaintained crates are checked across the whole graph | Accepted |
| [1025](1025-security-fixes-wait-out-the-age-gate-by-default.md) | A security fix waits out the one-day age gate unless we're exposed and it's urgent | Accepted |
| [1026](1026-python-is-a-supported-language-run-through-uv.md) | Python is a supported language, always run through uv | Accepted |
| [1027](1027-python-strictness-bar-basedpyright-strict-and-ruff.md) | The Python strictness bar is basedpyright strict, ruff and ruff format, with no warnings | Accepted |
| [1028](1028-python-strictness-extras-offered-at-project-start.md) | Python's strictness extras are offered at every project start | Accepted |
| [1029](1029-python-line-requires-python-and-python-version-move-together.md) | CI, `.python-version` and the `requires-python` floor share the newest stable Python line | Accepted |
| [1030](1030-uv-installs-locked-and-new-releases-wait-one-day.md) | uv installs are locked in CI, and new releases wait one day, set explicitly in `pyproject.toml` | Accepted |
| [1031](1031-source-builds-are-the-python-attack-surface.md) | Source builds are Python's install-script surface, so uv installs wheels only | Accepted |
| [1032](1032-python-advisories-are-checked-by-pip-audit-and-osv-scanner.md) | Python advisories are checked by pip-audit and OSV-Scanner, and every ignore is written in both | Accepted |
| [1033](1033-pypi-trusted-publishing-from-a-protected-environment.md) | Publishing to PyPI uses trusted publishing from a protected environment, never a token | Accepted |
| [1034](1034-provable-lite-has-a-python-form.md) | provable-lite has a Python form, and symbolic search strengthens rung 3 without reaching rung 4 | Accepted |
| [1035](1035-python-logic-beyond-provable-lite-moves-to-a-rust-core.md) | Python logic that needs more than provable-lite moves into a Rust core | Accepted |
| [1036](1036-no-behaviour-analysing-dependency-scanner-yet.md) | No behaviour-analysing dependency scanner yet; revisit when a compromise reaches a version range in use | Accepted |
