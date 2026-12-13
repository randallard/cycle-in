# 2026-12-13 (18): T4 built, item changes in History

Ryan, on ADR-0033 and ADR-0034: *"Accept and start"*. Both are **Accepted** (Status flipped on this
branch).

**Core:** `core/itemlog.ts`.
- `itemHistory(events, state)` walks `liveEvents` and returns a row for each listed change: added,
  renamed (with the old name), moved (old category), cadence (from and to), done, archived,
  unarchived, held and released. Each row carries its day, the item's name now and its category at
  the time.
- A Done takes its own `via: "done"` log: that entry's current minutes and trail, or none once it's
  removed. `foldedEntryIds` lists those logs, so Everything doesn't show them twice.
- Tests in `core/itemlog.test.ts` (5):
  - every listed kind in words;
  - the fold, shaped by a correction and by a removal;
  - an undone Done leaves no row;
  - no collapsing;
  - a property: every row is one live event of a listed kind, folded logs are real Done logs, and
    History's minute buckets are the same under all three filters.

**UI:**
- `ui/history.ts`:
  - `historyModel` takes the filter and the item rows. Its `TableRow` is now a union (time | item),
    sorted together, newest first, and "Show all" covers both.
  - Under a tag focus, item rows are hidden (items have no tags). Under a category focus, only that
    category's are shown.
  - Item rows read `<name, linked> done` with the change in muted plain text; a Done's minutes are
    in the Time column, with its trail.
- **Everything · Time only · Item changes** switch in the Entries header. It's kept for the session
  and starts on Everything.
- `cadenceLabel` moved from `app.ts` to `ui/format.ts`, so History can say "cadence: daily → weekly".

**Tests:**
- `e2e/history-item-changes.e2e.ts`, light and dark:
  - a Done (one row with its 5m), an archive whose row links to the item's page with Unarchive,
    the three filters, and axe;
  - an undone Done leaves only "added".
- `fix-entry` and `history-checkins` now press **Time only** before counting rows, since they test
  time entries.
- **Fixed a flaky test while here:** `history-checkins` put its fixture at today's noon, with a
  check-in at 12:25. So between noon and 12:25 local the check-in was in the future and History
  showed its time instead of its visit's range. It failed on main too. It now uses yesterday's noon
  until 1 pm.

**Gates:** lint 0, `tsc` 0, casts, 207 unit tests, 48 e2e, docs hygiene.

**Checked in Chrome** (preview, B3 test board):
- Everything lists 11 rows:
  - three Dones with their minutes, including Pay the plumber's `20m (was 30m)`;
  - Renew licence's cadence change;
  - seven "added".
- Return library books' Done, undone earlier today, has no row.
- Time only shows the three time entries, and the totals (50m) are the same.
- The first try showed the change text as a chip (all capitals, loud), so it's now plain muted
  text.

**Not committed yet:** waits for Ryan's check.

## Next
1. Ryan checks T4; then commit, PR, auto-merge, mark T4 Done.
2. Epic T is then complete; the next story is Ryan's pick.
