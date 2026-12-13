# 2026-12-13 (6): handoff, after D5, C5, B3 and the T1 story

Ryan may step away and clear this session, so this entry says where the 7561 session's cycle-in
work stands and where to pick up. PROGRESS.md belongs to the tenx session today (it's building B2),
so it gets its lines from that session, not from here.

**Merged today from this session:**

| Story | PR | Merge | Journal |
|---|---|---|---|
| D5, forking cycle-in starts clean | #72 | `d43a9b9` | [2026-12-13 (3)](2026-12-13-3-d5-forking-cycle-in-starts-clean.md) |
| C5, history shows each check-in as what it is | #73 | `c130d38` | [2026-12-13 (4)](2026-12-13-4-c5-history-shows-each-check-in.md) |
| B3, due dates on one-off items, with each item's own lead time | #75 | `a8319f2` | [2026-12-13 (5)](2026-12-13-5-b3-due-dates-on-one-off-items.md) |
| T1 story written (Done logs time) | #76 | `fc5fad5` | this entry |

This entry also marks D5, C5 and B3 Done in `stories.md`, and notes B3's per-item lead time there.

**Decisions Ryan made today, recorded where they belong:**
- A check-in made while a step loops attaches to the looping step (C5 journal).
- B3 shipped with each item's own lead time, 3 days when blank. ADR-0027 was rewritten for it before
  it merged.
- T1: a plain Done logs 5 minutes, with a menu beside Done to choose the time (`stories.md`, Epic T).
- Ryan counted Claude's Chrome checks, with their screenshots, as his local check for C5 and B3.

**Open, for whoever picks up:**
- **B2 (#74, branch `b2-efforts`, the tenx session's) conflicts with `main`** in one place:
  `docs/adr/README.md`. B2's row for ADR-0025 and B3's rows for 0026 and 0027 all go in after 0024.
  The fix is to rebase `b2-efforts` onto `main` and keep all three rows, in number order. A trial merge
  (`git merge-tree`) showed nothing else conflicts: `app.ts`, `types.ts`, `reduce.ts`, `style.css` and
  `stories.md` merge cleanly. That's the tenx session's to do unless Ryan says otherwise.
- **Journal numbering:** B2's journal is also numbered 2026-12-13 (3), like D5's. Both filenames are
  distinct, so nothing breaks.
- **PROGRESS.md** needs lines for D5, C5, B3 and T1 from the tenx session.

**Machine notes (7561):**
- This machine's pnpm (installed through mise, as `@pnpm/exe`) adds itself to `pnpm-lock.yaml` on every
  install or run. Revert it before committing (`git checkout pnpm-lock.yaml`). It was never committed.
- Playwright's Chromium is installed in the user cache for the current Playwright.

## Pick up here
1. **T1, Done logs time** (`stories.md`, Epic T). Start with its ADR. It has three open points:
   - double counting with time already logged on the same visit (proposal: a plain Done adds nothing
     then);
   - a forgotten Start (proposal: "since Start" leaves the menu past about 3 hours);
   - one event or two (proposal: `item-done` plus a `time-logged`, so older copies count the minutes).

   Then build the plain Done (`doneMinutes: 5` in `core/config.ts`) and the `Done ▾` split-button menu.
   It's independent of B2.
2. Or **B1, a not-started stage**, the other half (with B3) of B5, which moves Ryan's backlog in.
3. A new session should first `git fetch` and fast-forward `main`, then check whether B2 has merged.
