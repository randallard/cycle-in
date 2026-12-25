# cycle-in

A personal skill-cycling tracker — surfaces **what to practice or revisit right now**, cycling
old skills back in (so they don't atrophy) and pulling new ones into regular rotation (so they
build momentum), instead of relying on memory or a stale mental list.

**Use it here:** https://rk-cycle-in.github.io/cycle-in/ ([what it is, on one page](https://rk-cycle-in.github.io/cycle-in/about.html))

It moved there on 2026-12-20. If you used it at `randallard.github.io/cycle-in/`, open that address once
more: it walks you through bringing your data over.

> Status: working, still evolving. The board (what to do now, balanced by category), a
> stacked-column **history** view, an append-only event log persisted in IndexedDB, a
> **QuickStart** and **What next?** quick starts, **backups** by email or a synced folder, a
> **photo behind the app**, **efforts** with skills and tasks under them, starting your own
> **public site**, and **branching-video import** are all built and driven end to end in a
> browser. Researching an effort happens in [research-kit](https://github.com/randallard/research-kit)
> (see below). Phone reminders are next. Built with Vite + TypeScript (strict) + Vitest + `fast-check`, deployed via GitHub Actions
> to Pages. See [`docs/PROGRESS.md`](docs/PROGRESS.md) for exactly where things stand and what's
> next, and [`docs/stories.md`](docs/stories.md) for every story.

## What it does

The list items are called **time-options**. Most of this is built; what isn't says so (see
[`docs/PROGRESS.md`](docs/PROGRESS.md)).

- **A QuickStart** for someone new: pick a background photo, then say one thing you do, how
  often, and what it's part of, or loop part of a YouTube video. Add another, or choose a backup plan and go. It ends on
  **What next?**, short quick starts to take whenever you like: start an effort, use it on another
  device, start your public site, publish your first post, share a site with someone, join a
  site someone shared with you, and share items with someone privately. A category's
  page can also hand its list to someone as a link, with nothing to sign up for. *(built)*

- The main page shows the **next 5–10 things** to do right now, factoring in each time-option's
  cadence (daily / weekly / monthly / a specific time of day / one-off) — those whose
  preferred time-of-day has already passed today show up **in orange**. *(built)*
- **Mark one done**, **start** it without finishing yet, **hold** it on the list regardless of
  its normal schedule (and release later), or **log time spent** (duration, reps, notes, a link,
  tags) against a category/sub-category — whether or not it was ever on the suggested list.
  **Tags** are extra lenses beyond the one category: bucking bales can be *exercise* (what the
  balance weighs) tagged *farm work*. *(built)*
- **Category/sub-category/tag rollups** on a dedicated **history view** — stacked columns
  by day/week/month/year, drill into one category's sub-categories or one tag — so "how did
  drawing, music, programming, and exercise fit in this week" (or "how much farm work this
  summer") is answerable directly. *(built)*
- **Efforts and skills:** a category can be labelled a skill or an effort, put under another, and
  renamed; time adds up through the tree. *(built)*
- **Keep it safe:** choose how to back up (email it to yourself, or a folder you sync) and how
  often; the board says when a backup is due, and asks only when something has changed. Photos are
  backed up on their own. [`public/backup-help.html`](public/backup-help.html) shows how to file
  backups in Gmail, Outlook or iCloud. *(built)*
- **A photo behind the app:** your own, an example, or one found on Openverse, frosted so text
  stays readable, a different one each day. *(built)*
- **Private things and demo mode:** mark items, categories and background photos private, and demo mode
  leaves them out everywhere, for showing someone cycle-in or streaming it. It hides; it doesn't lock. *(built)*
- **Fix and undo:** a logged entry can be corrected or removed, and the last Done undone. *(built)*
- **Your public site:** a site of your own on GitHub Pages, from the
  [cycle-in-site-starter](https://github.com/rk-cycle-in/cycle-in-site-starter) template, its
  address kept in your log. It's built by [cycle-in-site](https://github.com/rk-cycle-in/cycle-in-site)
  at `v1`, so its fixes reach your site by themselves. Posts go to it in one tap with this device's
  key, or through GitHub's own pages without one. You can have more than one, such as one you share,
  and each post can be signed with your name. *(built)*
- Time-options can come from three places: **imported from
  [branching-video](https://github.com/randallard/branching-video)** — pick a video's
  `config.json`, choose which nodes are steps, and it becomes one time-option you walk step by
  step (advance / jump), attaching a progress link to the current step as a **check-in** *(built)*;
  cycle-in's own added items *(built)*; or a freeform custom list of reminders.
- **Research an effort:** in its own research site, made from
  [research-kit](https://github.com/randallard/research-kit) (see
  [Research an effort](#research-an-effort) below). *(new, being verified)*
- **Coming next:** cycle-in reading an effort's research site, and,
  later, an "every N minutes" cadence with **snooze** and a phone **reminder ding** (see
  [ADR-0005](docs/adr/0005-interval-cadence-foreground-reminders-snooze.md)).

Full design, including what's still explicitly undecided (the cross-device sync model, most
notably): [`docs/PROGRESS.md`](docs/PROGRESS.md).

## Research an effort

Research on an effort, such as "should I get more flexible, and how?", lives outside the app, in
its own repo and public site made from the [research-kit](https://github.com/randallard/research-kit)
template. An AI research partner works it through with you, peer-reviewed sources first, and the
research ends in decisions with skills and tasks to bring back here.

**Start with research-kit's [walkthrough](https://github.com/randallard/research-kit/blob/main/docs/walkthrough.md).** Its section 0 shows how
cycle-in, your [public site](https://github.com/rk-cycle-in/cycle-in-site) and research sites fit
together, and the path between them. research-kit is new and still being verified:
[issues and pull requests are welcome](https://github.com/randallard/research-kit/blob/main/CONTRIBUTING.md).

## Join in

Ideas, bug reports and pull requests are welcome: [`CONTRIBUTING.md`](CONTRIBUTING.md) says how, and how
decisions get made. Found a security problem? [Report it privately](SECURITY.md).

## Fork it

cycle-in is dual-licensed [MIT](LICENSE-MIT) OR [Apache-2.0](LICENSE-APACHE) (ADR-0014) — pick
whichever you prefer — and meant to be forked: the goal is that anyone can fork
this repo, adjust the config to their preferences, and start using it on their own GitHub
Pages — [`docs/SETUP.md`](docs/SETUP.md) walks through that end to end. User-tunable preferences live in one place — `src/core/config.ts` (`CycleConfig`):
the choices-list size (`maxOptions`, default 10) and the first day of the week
(`weekStartsOn`, default Monday) so far; new preferences accumulate there rather than being
scattered. A friendlier config surface (a settings file or in-app settings) comes with the
real UI.

A fork starts clean: no one's progress, photos or public site come with it (they live in each
person's browser and log). Its owner starts their own public site from **What next?**.

## Development

**Full walkthrough — prerequisites, running it, where your data lives, deploying your own
fork: [`docs/SETUP.md`](docs/SETUP.md).** The short version:

```bash
pnpm install
pnpm dev      # local dev server → http://localhost:5173/cycle-in/
pnpm test     # vitest + fast-check property tests
pnpm lint     # eslint (typescript-eslint strictTypeChecked)
pnpm build    # tsc --noEmit then vite build → dist/
```

Note the **`/cycle-in/` path** — `vite.config.ts` sets `base` for GitHub Pages and the dev
server honours it. Forking under a different repo name means changing that one line.

Install scripts are blocked by default (`.npmrc`); any dependency that genuinely needs a native
build step is reviewed and explicitly allowlisted in `pnpm-workspace.yaml`, never silently
allowed. See [`docs/adr/0002-npm-supply-chain-discipline.md`](docs/adr/0002-npm-supply-chain-discipline.md).

## Docs

- [`docs/SETUP.md`](docs/SETUP.md) — set up, run, and deploy your own copy (start here).
- [`docs/PROGRESS.md`](docs/PROGRESS.md) — current status, immediate next steps, open questions.
- [`docs/GOING-LIVE.md`](docs/GOING-LIVE.md) — what to do before streaming, Discord and an announcement.
- [`docs/adr/`](docs/adr/README.md) — Architecture Decision Records (the *why*).
- [`docs/journal/`](docs/journal/README.md) — dated narrative worklog.
- [`docs/reviews/`](docs/reviews/README.md) — monthly stance-review records.
- [`CLAUDE.md`](CLAUDE.md) / [`.claude/skills/project-conventions/`](.claude/skills/project-conventions/SKILL.md) — house conventions for anyone (human or Claude) working in this repo.
