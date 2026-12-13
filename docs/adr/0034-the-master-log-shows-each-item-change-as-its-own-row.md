# ADR-0034: The master log shows each item change as its own row, with no collapsing
- Status: Accepted
- Date: 2026-12-13 (accepted the same day: Ryan, *"Accept and start"*)
- Deciders: Ryan (story T4, 2026-12-13: *"start the t4 adr"*); proposed by Claude, for Ryan to
  accept or change

## Context
With item events in History (ADR-0033), a quick run of changes to one item, like a rename and then
a second rename to fix a typo, would be two rows a minute apart. Story T4 left open whether such
runs collapse into one row.

## Decision
- **Each listed event is its own row.** Nothing is merged by time window. The one exception is
  ADR-0033's: a Done and its own `via: "done"` log, which are one action.
- Rows sort newest first, the same as time entries, and the list's "Show all N entries" (T2)
  covers item rows too.

## Consequences
- What the list shows is exactly what was done, in order, with no rule about how close is "quick".
- A typo fixed twice shows twice. In a personal app that's rare, and it's honest.
- No collapse rule means nothing to tune and no surprising merges, such as a rename and an archive
  becoming one row.

## Alternatives considered
- **Collapse same-kind changes to one item within N minutes** ("renamed Plumber → Pay the plumber",
  skipping the step between): tidier, but N is arbitrary, the merged row hides a real step, and it
  makes the property "every row is one live event" harder to state and test.
- **Collapse only renames:** the commonest quick run, but a special case for little gain.
