# ADR-0029: A corrected entry shows its old value in the item's log, and only there
- Status: Proposed
- Date: 2026-12-13
- Deciders: Ryan (story T2, 2026-12-13: *"wondering if we have a way to update entries like if a three
  hour entry we want to change to 1 hour"*, then yes to adding T2 and this ADR); proposed by Claude,
  for Ryan to accept or change

## Context
Story T2 ([stories](../stories.md), Epic T) lets someone fix a logged entry. The core already folds
a `log-corrected` patch over its target entry and keeps the original event in the log (ADR-0003), so
the totals are right either way. What's open is what the screens show for an entry that was
corrected: only its current value, or the current value with the old one beside it.

The places an entry appears: the item's log list on its page, History's list, the category rollups
and the balance bar. The rollups and bar only ever show sums.

## Decision
- **Every sum uses the current value only**: rollups, the balance bar, History's totals and chart.
- **The item's log list shows the trail**, quietly: the current value, then the value it replaced,
  muted, as `1h00 (was 3h00)`. With several corrections it shows only the first value
  (`1h00 (was 3h00)`), not each step. A correction to the date or category reads the same way
  (`Dec 12 (was Dec 13)`).
- **History's list shows the current value only**, with no trail: it's for reading a period back,
  and the trail would make every row longer to help with a rare case. The item's page is one tap away.
- **A removed entry** (`event-retracted`) disappears from every list. Its Undo (story T3) is the only
  trail it gets.

## Consequences
- A wrong 3-hour entry is fixed in one place, and the totals never show both values.
- Someone looking at the item's log can see that an entry was changed and what it was, which matters
  when an entry was fixed on another device and then synced.
- The fold needs to keep each corrected entry's original value: a small addition to `LogEntryState`
  (for example `was?: { minutes?, effectiveDay?, category? }`), set on the first correction only.

## Alternatives considered
- **Current value only, everywhere:** simplest, but a fix made on another device looks like the data
  changed by itself.
- **The full trail, every step, everywhere:** complete, but it lengthens History's list for a rare
  case, and the event log already keeps every step for anyone who exports it.
