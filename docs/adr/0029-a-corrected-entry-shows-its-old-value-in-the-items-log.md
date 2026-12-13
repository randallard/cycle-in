# ADR-0029: A corrected or removed entry shows its old value wherever entries are listed
- Status: Accepted
- Date: 2026-12-13 (accepted the same day: Ryan's *"Yes, start T3"* answered "accept ADR-0029 and start building T3?")
- Deciders: Ryan (story T2, 2026-12-13: *"wondering if we have a way to update entries like if a three
  hour entry we want to change to 1 hour"*, then yes to adding T2 and this ADR, then *"the removed entry should show in the log right?"*, then, on History as the master log,
  *"Yes, plus item events"*);
  proposed by Claude, for Ryan to accept or change

## Context
Story T2 ([stories](../stories.md), Epic T) lets someone fix a logged entry. The core already folds
a `log-corrected` patch over its target entry and keeps the original event in the log (ADR-0003), so
the totals are right either way. What's open is what the screens show for an entry that was
corrected: only its current value, or the current value with the old one beside it.

The places an entry appears: the item's log list on its page, History's list, the category rollups
and the balance bar. The rollups and bar only ever show sums.

## Decision
- **Every sum uses the current value only**: rollups, the balance bar, History's totals and chart.
- **Both entry lists show the trail**, quietly: the item's log, and History's Entries list, which
  is the app's master log. Each shows the current value, then the value it replaced,
  muted, as `1h00 (was 3h00)`. With several corrections it shows only the first value
  (`1h00 (was 3h00)`), not each step. A correction to the date or category reads the same way
  (`Dec 12 (was Dec 13)`).
- **A removed entry stays in both lists, marked removed**: muted and struck through, as
  `~~3h00~~ removed`, with **Put back** beside it. It counts in no sum.
- **So Remove is a correction, not a retraction:** it writes a `log-corrected` whose patch sets
  `removed: true`, and Put back (or the status line's Undo) writes one setting `removed: false`. A
  retraction can't be taken back: `liveEvents` drops every retracted target and every retraction, so
  retracting a retraction doesn't restore anything. `event-retracted` stays what it is for: undoing a
  whole event moments after it was written (story T3's Undo a Done).

## Consequences
- A wrong 3-hour entry is fixed in one place, and the totals never show both values.
- Someone looking at the item's log can see that an entry was changed and what it was, which matters
  when an entry was fixed on another device and then synced.
- The fold needs to keep each corrected entry's original value: a small addition to `LogEntryState`
  (for example `was?: { minutes?, effectiveDay?, category? }`), set on the first correction only.
- `log-corrected`'s patch gains an optional `removed: boolean`, and `LogEntryState` a `removed` flag
  that every sum (rollups, balance, History, T1's "already logged today") skips. Older copies of the
  app ignore the unknown field and would still count the entry; that's acceptable for a one-person
  app whose copies update together, and the event stays in the log either way.

## Alternatives considered
- **History shows current values only, with no trail or removed rows** (this ADR's second draft):
  Ryan looks for a removal in the master log (*"Is there a master log? That's what i was thinking of
  where the item removal should appear"*), so History has to show it.
- **Remove as `event-retracted`**, the entry vanishing from every list (this ADR's first draft): Ryan
  expected a removed entry to stay in the log (*"the removed entry should show in the log right?"*),
  and a retraction can't be put back.
- **Current value only, everywhere:** simplest, but a fix made on another device looks like the data
  changed by itself.
- **The full trail, every step, everywhere:** complete, but it lengthens History's list for a rare
  case, and the event log already keeps every step for anyone who exports it.
