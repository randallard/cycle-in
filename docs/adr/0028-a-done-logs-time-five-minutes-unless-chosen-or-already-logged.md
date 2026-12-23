# ADR-0028: A Done logs time: five minutes, or what the menu chooses, unless time is already logged that day
- Status: Superseded by [ADR-0045](0045-a-plain-done-after-start-logs-the-time-since-it.md) in part: the plain-Done rule after a Start; and by [ADR-0066](0066-how-long-a-done-took-is-chosen-after-it.md) in part: the menu beside Done; the rest stands
- Date: 2026-12-13
- Deciders: Ryan (story T1, 2026-12-13: *"go with a default of 5 minutes with an optional log time
  when clicking done"*, and *"Do … 1"*, start T1 with its ADR); the three open points settled by
  Claude as the story proposed, for Ryan to overrule before merge

## Context
Story T1 ([stories](../stories.md), Epic T): today **Done** writes only `item-done`, and a category's
minutes and the balance bar add up only `time-logged` minutes. So most Done clicks count for nothing.
Ryan chose a default of 5 minutes for a plain Done, with a way to choose the time. The story left
three points for this ADR: double counting, a forgotten Start, and one event or two. A fourth came up
while building it: visits (ADR-0022) treat every `time-logged` as a visit of its own, so a Done that
also logs time would show as two visits.

## Decision
- **A Done that logs time writes two events: `item-done`, then a `time-logged`** for the item's
  category and sub-category, the same day, with the minutes, and `via: "done"`. It isn't one event
  with minutes on `item-done`, because then older copies of the app, and the rollups, wouldn't count
  them. The minutes are an ordinary log entry, so they can be corrected or retracted like any other.
- **A plain Done logs `doneMinutes` (config, default 5), unless the item already has minutes logged
  that day.** Then it logs nothing more, and the status line says so. This is what stops Start → Log
  time… → Done from counting twice. It's checked against the day's log, not the visit, because a log
  already closes its visit (ADR-0022).
- **The menu beside Done (`Done ▾`) always logs what it says**, already logged or not:
  - **since Start**, the minutes since the item's open visit began today. It's offered only when there
    is one, and only up to 3 hours (`sinceStartCapMinutes`), so a Start left running all day is never
    one tap away;
  - 5, 10, 15, 30, 45 or 60 minutes;
  - **no time**: an `item-done` alone, as before;
  - **other…**: a minutes box (1 to 1440).
- **A Done's own log isn't a visit.** `deriveVisits` skips a `time-logged` with `via: "done"`, so the
  Done is the one visit event, as it was. The rest of ADR-0022's rules are unchanged.
- The rules live in `core/donetime.ts`: what a plain Done logs, the "since Start" minutes, and the menu's
  choices. They're pure and property-tested. The UI only renders them and dispatches the events.

## Consequences
- The balance bar and category totals move when things are done, which is what Ryan asked.
- Past Dones are unchanged: nothing is added to old data.
- An older copy of the app counts a Done's minutes (it reads `time-logged`) but shows the extra log as a
  visit, since it doesn't know `via`. That's harmless and only affects the visits list there.
- A plain Done on an item worked for longer than 5 minutes without Start or Log time undercounts. The
  menu is the fix, and a per-item usual time (option D in the T1 discussion) stays a possible later
  story.
