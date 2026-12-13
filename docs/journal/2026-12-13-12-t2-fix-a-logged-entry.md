# 2026-12-13 (12): T2 built, fix a logged entry

Ryan: *"Start T2"*, after T3 merged (#82). It's built to
[ADR-0029](../adr/0029-a-corrected-entry-shows-its-old-value-in-the-items-log.md), accepted.

**Core:**
- `log-corrected`'s patch gains `removed?: boolean`.
- `reduce` keeps removed entries out of `state.logEntries` and in a new `state.removedEntries`.
  Every sum already reads `logEntries`: rollups, the balance, selection weights, History's
  totals and T1's "already logged today". None of them changed, and none can count a removed entry
  by mistake. Only the two lists merge `removedEntries` back in.
- `LogEntryState.was` keeps the first value a correction replaced (minutes, day, category).
  Correcting a value back to what it was clears its trail. The trail is captured before the
  patch is applied; the first try captured it after, and lost the category's old value.
- Tests in `core/corrections.test.ts` (6):
  - the trail, the first value kept, cleared when corrected back, day and category trails;
  - remove and Put back;
  - a property that, after any run of corrections and removals, the sums equal those of a log
    written with the final values.

**UI:**
- **The item's log:**
  - Each entry gets a small `edit` button. It opens a box (minutes focused, and the day) with
    Save, Remove and Cancel.
  - Save writes one `log-corrected` with only what changed and says `home: 30m → 20m on Dec 13`.
  - Corrected entries read `20m (was 30m)`.
  - Removed ones stay listed, muted, with the amount struck through, a "removed" chip and Put back.
    After Ryan's review (*"I'd like the text of the item to be struck through as well as dimmed"*),
    the item's text is struck through too, in History and in the item's log alike.
- **History:**
  - Removed rows and the trail show the same way, with Put back.
  - Every item name links to its page (a done or archived item's page is reachable again).
  - "Show all N entries" appears past the 15 most recent; it resets when the period or focus
    changes.
- **Remove** reuses T3's status-line Undo. `ui.undo` is now a union (`done` | `remove`), and a
  remove is undone with `removed: false`, not a retraction (ADR-0029).
- Tests: `e2e/fix-entry.e2e.ts`, light and dark, axe with the box open and on a removed row:
  - 180 → 60 with the trail; remove; Undo; remove; History's removed row and link; Put back
    from History; home back to 1h00;
  - 17 entries, then show all.

**Gates:** lint 0, `tsc` 0, casts, 202 unit tests, 44 e2e, docs hygiene.

**Checked in Chrome** (preview, B3 test board): from History's new link to "Pay the plumber", I
edited 30 → 20, which showed "home: 30m → 20m on Dec 13" and `20m (was 30m)`. Then I removed it:
the entry was struck through with Put back, and the status line offered Undo. History showed the
row removed; Put back from there gave `20m (was 30m)` and a week of 50m (25 + 5 + 20).

**Known, left alone:** a removed entry still counts as a visit (visits are derived from events,
ADR-0022), so an item's visits list keeps the time it was logged. Visits record that you engaged,
not minutes, so it's harmless. T4 can revisit it if it matters.

**Not committed yet:** waits for Ryan's check.

## Next
1. Ryan checks T2; then commit, PR, auto-merge, mark T2 Done.
2. T4, item events in the master log: its ADR first.
