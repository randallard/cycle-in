# Your own cycle-in: fork it, run it, keep it current

If you just want to *use* cycle-in, the deployed copy is at
https://rk-cycle-in.github.io/cycle-in/ and needs no setup at all. This guide is for having
**your own copy**: a fork, deployed to your own GitHub Pages, that you can run locally and change,
and that still takes Ryan's later fixes.

## Fork it: you start clean

**A fork never brings anyone's progress.** Progress isn't in the repo: it lives in your browser
(IndexedDB, `src/shell/storage.ts`), and your fork's Pages site is its own origin
(`<your-organization>.github.io`), so its storage is separate from Ryan's even on the same device. Your fork opens
empty. CI keeps it that way: a committed event export (`"format": "cycle-in-events"`) fails the
build (`pnpm progress-check`), so nobody's history ever ends up in a repo someone else forks.

1. **Make a free organization for it** at https://github.com/organizations/plan, named something like your
   initials and `cycle-in` (`ab-cycle-in`). Keep only cycle-in in it. A browser shares storage between all
   the sites of one account, so on your own account any of your other sites could read your cycle-in, and
   the key for publishing in one tap when that comes
   ([ADR-0053](adr/0053-cycle-in-moves-to-an-address-of-its-own.md)). A fork on your own account works too,
   with that risk.
2. **Fork** [rk-cycle-in/cycle-in](https://github.com/rk-cycle-in/cycle-in) on GitHub, choosing the
   organization as the owner.
3. **Change the base path if your fork isn't named `cycle-in`.** In `vite.config.ts`, `base` must
   match your repository name exactly, with both slashes:
   ```ts
   base: "/your-repo-name/",
   ```
   Skip this and the deployed page loads but every asset 404s: a blank screen with console
   errors. It's the most common fork mistake.
4. **Your own defaults, if you want them,** are in `src/core/config.ts`: the length of the choices
   list, the first day of the week, and the branching-video player a QuickStart video opens in.
   Nothing else in the repo is personal.
5. **Turn on Pages.** Settings → Pages → Source: **GitHub Actions**. Then Settings → Secrets and
   variables → Actions → Variables: add `DEPLOY_PAGES` = `true`. The `deploy to Pages` job in
   `.github/workflows/ci.yml` only runs when that variable is set.
6. **Push to `main`.** CI lints, tests, builds, runs the supply-chain checks, and deploys. Your copy
   lands at `https://<your-organization>.github.io/<your-repo-name>/`, empty and ready.

That's every change a fork needs. You only need the rest of this guide to run or change it locally.

## Pulling in fixes later

Your fork doesn't update itself. When Ryan's copy has fixes you want, use GitHub's **Sync fork**
button on your fork's main page (Sync fork → Update branch). From a local clone, the same thing is:

```bash
git remote add upstream https://github.com/rk-cycle-in/cycle-in.git   # once
git fetch upstream
git merge upstream/main
git push
```

If you changed only `vite.config.ts`'s `base` and `src/core/config.ts`, those are the only places a
sync can conflict. Your progress is never touched by a sync, since it isn't in the repo.

## Running it locally

Every command below was run from a clean clone. Versions last checked 2026-12-13.

### Prerequisites

| | Version | Why |
|---|---|---|
| **Node** | ≥ 26.0.0 | `engines` in `package.json` ([ADR-1022](adr/1022-ci-the-engines-floor-and-types-node-share-the-active-lts.md)) |
| **pnpm** | 12.29.0 | pinned via `packageManager` ([ADR-0021](adr/0021-move-to-pnpm-12.md)) |

Node 25 and later no longer ship Corepack, so install pnpm itself:

```bash
npm install -g pnpm@12.29.0
```

Check both before continuing:

```bash
node --version   # v26.0.0 or newer
pnpm --version   # 12.29.0
```

There is no database, no server, no API key, and no account. Your data lives in your browser.

### Clone and install

```bash
git clone https://github.com/<your-organization>/cycle-in.git   # your fork, or rk-cycle-in/cycle-in to try it
cd cycle-in
pnpm install --frozen-lockfile
```

**Install scripts are blocked by default** (`ignore-scripts=true` in `.npmrc`) — that's
deliberate, not a misconfiguration. Any dependency needing a native build step gets reviewed and
explicitly allowlisted in `pnpm-workspace.yaml`. See
[ADR-0002](adr/0002-npm-supply-chain-discipline.md). If an install ever *seems* to need a script,
that's a decision to make, not a setting to flip.

## Run it

```bash
pnpm dev
```

Then open the URL it prints — **http://localhost:5173/cycle-in/**.

> ⚠️ **Mind the `/cycle-in/` path.** `vite.config.ts` sets `base: "/cycle-in/"` so the GitHub
> Pages build resolves its assets. The dev server honours the same base. Plain
> `http://localhost:5173/` redirects, but if you've bookmarked a bare-root URL from another
> project, that's the confusion. Renaming the repo in a fork? See
> [Fork it](#fork-it-you-start-clean): this is the one setting you must change.

First load shows the empty state — **Add an item…**, **Import a video…**, **Import backup…**.
Add one item and it starts working; nothing else needs configuring.

### Running more than one copy at once

Handy when someone else already has the dev server going, or you want a scratch profile:

```bash
pnpm dev --port 5199 --strictPort
```

Each port is a **separate browser origin, and therefore a separate IndexedDB** — `:5199` cannot
see `:5173`'s items. That's an isolation feature when you want a clean slate, and a surprise if
you switch ports and think your data vanished. It didn't; go back to the original port.

## Where your data lives

Everything is an append-only event log in **IndexedDB, in that browser, on that machine**. There
is no sync and no server copy.

Consequences worth knowing before you rely on it:

- Different browser, different profile, or private window → different data.
- Clearing site data for `localhost` (or your Pages domain) **deletes your log.**
- Moving between machines is manual and deliberate: **Back up** writes a
  JSON bundle, **Import backup…** merges one in. The merge is a union by event id, so importing
  the same bundle twice is harmless and two devices' logs combine cleanly in either direction.
  **What next? → Use it on another device** walks through it.
- **Back up** is your backup. cycle-in asks you to choose a plan (email it to yourself, or a folder
  you sync; once a day by default) at the end of the QuickStart, or on the board after your first
  progress, and says when a backup is due. [`backup-help.html`](../public/backup-help.html) shows how
  to file them in your email. Photos are backed up separately, from **Background…**.
- The backup plan, the background photos, and which quick starts you've done here are settings of
  this browser, not part of the log, so they don't travel in a bundle. Your public site's address
  is in the log, so it does.

## Importing a video

The **Import video…** flow reads a
[branching-video](https://github.com/randallard/branching-video) `config.json` — the node graph,
not a video file. Pick which nodes become ordered steps, and the result is one time-option you
walk step by step.

Two config shapes both work: a *branching* show (nodes wired by `choices`, whose main line is the
`default: true` spine) and a *flat tutorial* (`choices: []` on every node, an ordered list of
timestamped segments — the nodes are the steps). The picker preselects a sensible default for
each and lets you toggle and reorder before committing.

To try it without having a branching-video project, save this as `demo-config.json`:

```json
{
  "title": "Demo drill",
  "masterVideoId": "aqz-KE-bpKQ",
  "nodes": [
    { "id": "n1", "title": "Step one", "start": 0,  "end": 45, "choices": [] },
    { "id": "n2", "title": "Step two", "start": 45, "end": 120, "choices": [] },
    { "id": "n3", "title": "Step three", "start": 120, "choices": [] }
  ]
}
```

Import it, give it a name and category, and **Add to rotation**. Feeding it the wrong file is
safe — the parser rejects non-configs with a specific reason, and recognises a cycle-in event
bundle well enough to tell you to use **Import backup…** instead.

## The other commands

```bash
pnpm test     # vitest + fast-check property tests
pnpm test:watch
pnpm lint     # eslint (typescript-eslint strictTypeChecked), zero-warnings
pnpm build    # tsc then vite build → dist/
pnpm preview  # serve the built dist/ — also at /cycle-in/
```

`pnpm preview` is worth a look before you deploy: it serves the real production build, so it
catches base-path and asset problems that `pnpm dev` papers over.

Design prototypes are served alongside the app at
**http://localhost:5173/cycle-in/prototypes/** — static HTML mockups, no build step. New UI
prototypes belong there rather than anywhere outside the repo.

## Verifying a change

Tests and typecheck aren't enough for UI work: this codebase has had bugs that were *green in
every test* and obvious within seconds of clicking (see
[journal 2026-07-18-1](journal/2026-07-18-1-phase-1-browser-verification-and-fixes.md)). Run the
app and drive the thing you changed. `.claude/skills/verify/SKILL.md` has a repeatable headless
recipe if you want one.

## Troubleshooting

| Symptom | Cause |
|---|---|
| Blank page at `http://localhost:5173/` | Missing base path — use `/cycle-in/` |
| Deployed page blank, assets 404 | `base` in `vite.config.ts` doesn't match the repo name |
| pnpm complains about the Node version | Node < 26: install Node 26 or newer |
| `corepack: command not found` | Node 25+ doesn't ship Corepack; `npm install -g pnpm@12.29.0` |
| A fork opened with someone's items in it | It can't: progress is in the browser. Check you're on your own Pages URL, not theirs |
| "My items are gone" | Different port, browser, profile, or cleared site data — each is its own IndexedDB |
| Port 5173 already in use | Another copy is running; `pnpm dev --port 5199 --strictPort` |
| A dependency wants a postinstall script | Blocked on purpose — read [ADR-0002](adr/0002-npm-supply-chain-discipline.md) before allowlisting |
