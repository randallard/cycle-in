# 2026-11-22 (2): C3, every visit records its time

The first story built from [`stories.md`](../stories.md). It's on branch `c3-visits`,
**uncommitted, for Ryan's check**. [ADR-0022](../adr/0022-a-visit-is-derived-from-the-events-already-logged.md)
records the rules.

**What was found first:**
- The log already had what visits need: `item-started`, `item-done`, `time-logged` and
  `bv-node-advanced` each carry a time.
- The reducer kept only the latest start (`startedAt`), and dropped it on done.
- Nothing anywhere read `startedAt`.
- Opening an item's page (`#item/<id>`) recorded nothing.

So visits are derived, and the only new data is one optional field.

**Built:**
- `core/reduce.ts`: `liveEvents`, the dedupe, retraction and sort step, pulled out of `reduce` so
  `deriveVisits` reads the same set.
- `core/events.ts`: `item-started` gets `via?: "opened"`.
- `core/visits.ts`: `deriveVisits` and `visitedToday`.
- `core/visits.test.ts`: 10 examples, one per rule, plus 4 fast-check properties. Every visit event
  is in exactly one visit of its own item. Visits are ordered and never overlap. Arrival order doesn't
  matter. A retracted event is in no visit.
- `ui/app.ts`: opening an item's page records an opened start once a day (guarded so a double render
  can't write twice), and the page gets a **visits** panel. A same-minute range shows as one time.
- `e2e/visits.e2e.ts`: open → one visit marked "opened"; leave and reopen → still one; reload → still
  one; Done → still one, now with its end.

Two design catches made while building:
- A done with no start would have looked like an open visit. Now its end is its start.
- Recording on *every* page open would add a visit each time Ryan looked at history after finishing.
  So it's once a day, and Start always records.

Gates: lint 0, `tsc -b` 0, 130 unit tests, 12 e2e.

## Next
1. Ryan checks it: run `pnpm dev`, add an item, open it, press Done, and look at the visits panel.
   Then commit and open a PR.
2. C4: the check-in link becomes optional.
