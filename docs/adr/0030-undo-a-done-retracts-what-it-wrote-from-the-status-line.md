# ADR-0030: Undo a Done retracts exactly what the Done wrote, from the status line
- Status: Superseded by [ADR-0047](0047-a-done-can-be-removed-from-history-after-the-fact.md) in part: a Done can also be removed from History, at any time after; "only the latest Done can be undone" no longer holds
- Date: 2026-12-13
- Deciders: Ryan (story T3, 2026-12-13: *"an unobtrusive confirmation like a [toast] that has a link
  where you can undo and have the item added back if you accidentally clicked done"*, then *"Yes,
  start T3"* on the shape below)

## Context
A Done (story T1, ADR-0028) writes an `item-done` and, unless it logs no time, a `time-logged` with
`via: "done"`. A Done tapped on the wrong item takes the item off the board and adds minutes to its
category. The app already confirms each Done on its status line, a `role="status"` live region, and
the core already has `event-retracted`, which `liveEvents` applies before every fold: `reduce`,
`deriveVisits` and `sinceStartMinutes` all read it.

## Decision
- **Undo sits on the status line**, as a quiet underlined button beside the Done's message. There is
  no new toast component: the status line is already the app's unobtrusive confirmation, and screen
  readers already hear it.
- **Undo retracts exactly the events that Done wrote**, by id: the `item-done`, and the `via: "done"`
  log when there was one (`undoDone` in `core/donetime.ts`). Nothing else: a Start before the Done is
  untouched, so "since Start" is offered again; a log written before the Done stays.
- **It's shown only while the status line still carries that Done's message.** Any later message
  (another Done, a log, an error) replaces it, and Undo goes with it. There's no timer, so the button
  never disappears while it's being read. It isn't kept across a reload.
- **Undo says what it did:** `put back "Water the plants" · 5m taken back from home`. There is no
  redo: the Done is one tap away.
- **A retraction is right here and not a correction** (contrast ADR-0029's Remove), because an undone
  Done is a slip, not history, and is never itself put back.

## Consequences
- A Done then its Undo folds to the same items, sums, visits and "since Start" as never pressing it;
  a property test holds the app to that.
- The event log keeps the Done and its retractions; T4 (the master log) decides whether to show them.
- Only the latest Done can be undone. An older one is fixed through T2: its minutes by correcting the
  entry, and the item through its cadence.

## Alternatives considered
- **A toast with a timer** (the common pattern): it disappears on its own, sometimes while being read,
  and adds a component the app doesn't have.
- **Undo as a `log-corrected` / un-done event** so it could be redone: more events for a slip, and
  nothing would read the redo.
