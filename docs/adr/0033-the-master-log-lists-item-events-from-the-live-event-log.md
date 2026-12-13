# ADR-0033: The master log lists item events from the live event log, so an undone Done leaves no row
- Status: Accepted
- Date: 2026-12-13 (accepted the same day: Ryan, *"Accept and start"*)
- Deciders: Ryan (story T4, 2026-12-13: *"Yes, plus item events"*, then *"start the t4 adr"*);
  proposed by Claude, for Ryan to accept or change

## Context
Story T4 ([stories](../stories.md), Epic T) puts item events in History's Entries list, the app's
master log, next to time entries. Today that list is built from `state.logEntries`, the fold's
output. Item events have no folded list of their own: `reduce` turns them into each item's current
state and keeps no history. So T4 needs a new source, and the choice of source decides what an
undone Done looks like.

There are two sources to choose from:
- **The raw log:** every event, retracted or not. An undone Done would show, as "done" followed by
  "undone".
- **The live log**, `liveEvents`: it drops retracted events and their retractions. `reduce`,
  `deriveVisits` and `sinceStartMinutes` already read it. An undone Done would leave no row.

## Decision
- **Item rows are derived from `liveEvents`**, by a pure function in `src/core/` (for example
  `itemHistory(events, items)`). A row is the event's day, the item, and what happened in words.
- **So a Done taken back with Undo (T3) leaves no row.** Undo is for a slip noticed at once, and a
  row would record the slip rather than the day (ADR-0030 already treats it as never having
  happened).
- **Listed kinds:** `item-added`, `item-renamed` ("renamed from Plumber", with the previous name
  found by walking back), `item-recategorized` ("moved from health"), `cadence-changed` ("daily →
  weekly"), `item-done`, `item-archived`, `item-unarchived`, `item-held`, `item-released`.
  Not listed: Starts of either kind (they're visits, on the item's page), `impression-shown`,
  `dismissed-today`, `priority-bumped`, the loop and branching-video steps, and kinds this version
  doesn't know.
- **A Done and its own `via: "done"` log are one row:** "done · 5m". That log's current state
  (ADR-0029) shapes it: "done · 20m (was 5m)", and plain "done" once it's removed (the removed log
  still shows, struck through, under Time only).
- **Sums never read item rows.** The chart, tiles and totals stay minutes-only.

## Consequences
- Every row comes from a live event of a listed kind, and showing or hiding item rows can't change
  a total; property tests hold both.
- The app writes no new event kind, so older copies read the log unchanged.
- An undone Done's events are still in the exported event log for anyone who needs the slip.

## Alternatives considered
- **The raw log, with "done, then undone":** a complete record, but it turns every slip into two
  rows of noise in the place Ryan looks back over a week.
- **A folded per-item history in `State`:** more state for one list; deriving at render from
  `liveEvents` matches how visits are already done (ADR-0022).
