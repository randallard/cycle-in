# 2026-12-17 (10): T7, History says what happened, and when, and fits a phone

Queue item 4 from Ryan's UAT run (finding 12), on `history-what-happened` in the
`../cycle-in-wt-filter` worktree, after T6 (#119, merged) and the filter fix (#118, merged).

**What.** History's Entries rows start with a **what happened** label (Added, Done, Renamed, Moved,
Cadence changed, Archived, Unarchived, Held on list, Released, Time logged, Check-in) and a
**When** with the time of day. The plan in the UAT notes, as agreed: its own column on a computer;
on a phone a stack. Story T7. No ADR: T4's ADR-0033 and ADR-0034 decide which rows are listed, not
how a row reads.

**How.**
- `changeText` became `changeLabel` (the label) and `changeDetail` (the "from Plumber" or
  "daily → weekly" beside the name, empty for the rest).
- Time rows carry `happened`: Check-in when the entry has a link or a note or no minutes, else Time
  logged. Entries don't record which form made them, so this reads what's there; a Done's own log
  shows under Done (Everything folds it, ADR-0033) and as Time logged under Time only.
- Rows carry `at`. `whenHtml` adds the clock time only when `at` falls on the row's day, since a
  retroactive entry's clock time belongs to a different day.
- Empty sub-category, tags and time cells get class `none`: "—" on a computer, left out on a phone.
- CSS at `max-width: 640px`: the table and body go `display: block`, each row a grid
  (`happened when min` / `what` / `cat` / `sub` / `tags`), the header row visually hidden.

**Checked locally:** types, lint, casts, 316 unit, 138 e2e. New: at 390 px a Done and an Added read
`Done` and `Added` with a time of day, the 5m sits wholly on screen, empty sub-category and tags are
hidden, the page doesn't scroll sideways, axe is clean; at 1200 px the "What happened" column header
shows. One older test now expects "Added" for "added".

**Quick starts:** none walk History. **Next:** Ryan reviews it on his phone; then queue item 5, the
QuickStart asks what a task is part of (story and ADR first).
