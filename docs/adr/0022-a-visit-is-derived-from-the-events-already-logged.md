# ADR-0022: A visit is derived from the events already logged, and opening an item's page starts one once a day
- Status: Accepted
- Date: 2026-11-22
- Deciders: Ryan (story C3, accepted 2026-11-22: *"the timestamp or range should be collected by
  default for every possible task"*); built by Claude

## Context
Story C3 ([stories](../stories.md)) asks for each visit's time to be recorded without anyone doing
anything, as a range when the end can be seen. The log already holds most of what that needs:
`item-started` (pressing Start), `item-done`, `time-logged` (a log or a check-in) and
`bv-node-advanced` each carry their own time. But the reducer keeps only the latest start
(`startedAt`) and deletes it on done, and nothing reads `startedAt` at all. So there's no visit
history, and opening an item's page records nothing.

## Decision
- **Visits are derived, not stored.** `core/visits.ts` `deriveVisits` folds the same live event set
  as `reduce` (`liveEvents`: deduplicated, retractions applied, in (at, id) order) into each item's
  visits. There's no new event kind, so older data already has visits, and the visits sync and merge
  as the events do.
- **The rules:**
  - A start begins a visit, unless one is already open that day, in which case it joins it.
  - A done or a log closes the open visit when it's the same day, giving the visit a range. With no
    open visit, it's a visit of its own, whose end is its start.
  - A step advance joins the open visit, or begins one.
  - **An open visit never runs past its day.** A start the next day begins a new visit, and leaves the
    old one as its start time alone, rather than drawing a range across the night.
- **Opening an item's page (`#item/<id>`) records `item-started` with `via: "opened"`**, the first
  time the item is opened that day (`visitedToday`). Pressing Start always records a start.
  Archived items record nothing.
- The item's page lists its visits, newest first: the day, then the range, or the start alone. A
  visit begun by opening the page is marked "opened".

## Alternatives considered
- **A new `item-visited` event kind.** It keeps "looked at" apart from "started", but older
  reducers would count it as unknown, and the existing events already say when each visit began and
  ended. `via: "opened"` on `item-started` keeps the distinction with a field an older reader ignores.
- **Record every page open.** Then looking at an item's history right after finishing would add a
  visit each time. Once a day, plus every explicit Start, is the smallest rule that keeps "accessed"
  meaningful.
- **Let an open visit end at the next start, whenever that is.** That gives ranges that span days,
  which say nothing about practice.

## Consequences
- Every item now has visits, imported or not, and items logged before this change show visits from
  their dones and logs.
- Opening an item's page writes one event per day per item. Over ADR-0003's growth estimate that's a
  few events a day, which is small next to impressions.
- `startedAt` in `ItemState` is still derived and still unread. C5 (the history display) can replace
  it with visits, or remove it.
- The time a visit shows is when it happened in the app (`at`), not a log's `effectiveDate`. A log
  backdated to yesterday is a visit today, which is when it was recorded.
