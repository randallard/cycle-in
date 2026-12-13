# ADR-0026: A due date is part of a one-off's cadence, not a new event
- Status: Accepted
- Date: 2026-12-13
- Deciders: Ryan (story B3, accepted 2026-11-22; picked to build 2026-12-13); built by Claude

## Context
Story B3 ([stories](../stories.md)) gives a one-off time-option an optional due date. A one-off
today is `cadence: { kind: "one-off" }`, due until it's done once (ADR-0003). The cadence is set by
`item-added` and replaced whole by `cadence-changed`, and the reducer copies the cadence object
as it is.

A due date could live in a new event (`due-date-set`), or on the cadence.

## Decision
- **The due date is a field of the cadence:** `cadence.due`, a day key (`"YYYY-MM-DD"`), meaningful
  only when `kind` is `"one-off"`. It's written by the same events as the rest of the cadence:
  `item-added` when the item is made, `cadence-changed` when it's set, moved or cleared.
- **`dueDate(cadence)` in `core/cadence.ts` is the one reader.** It returns the date only for a
  one-off whose `due` is a valid day key. Any other kind, or a malformed value merged in from
  elsewhere, has no due date. The forms only write `due` for a one-off.

## Consequences
- **No new event kind**, so nothing changes for sync or for older copies of the app. An older copy
  keeps the field (it copies the cadence whole) and ignores it, so the item stays an ordinary one-off
  there.
- Changing or clearing a due date is a cadence change, so the history shows it the way it shows any
  other cadence change.
- A due date on another kind is representable in the log but never read. If repeating items ever
  need due dates, that's a new decision.
