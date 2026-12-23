# ADR-0066: How long a Done took is chosen after it
- Status: Accepted
- Date: 2026-12-23
- Deciders: Ryan ("In the message after Done", from a menu, 2026-12-23); drafted by Claude; accepted by Ryan 2026-12-23
- Supersedes in part: [ADR-0028](0028-a-done-logs-time-five-minutes-unless-chosen-or-already-logged.md), on the menu
  beside Done

## Context
ADR-0028 put a menu beside every Done to choose how long it took. Most Dones are left at the usual time, so
every row carried a second small button for the few that aren't, and choosing had to come first.

## Decision
**Done is one button. The line after it says how long was logged, with *Change time* beside Undo.**

- *Change time* offers what the menu did: since Start, an amount, no time, or other.
- **The time is replaced, not corrected:** what the Done logged is retracted and the new time logged, so the log
  has one Done with the time chosen. Undo then takes back the Done and that time.
- **The line stays at the foot of the screen for 12 seconds,** where the thumb is, then goes back to the top of
  the page. It stays while the time is being chosen. The Done may be far down a list.
- What a plain Done logs is unchanged (ADR-0028, ADR-0045).

## Alternatives considered
- **The arrow on every row:** always there, and in the way of the row's own words on a phone.
- **In the ⋯ menu:** two taps before the Done, for something remembered after it.

## Consequences
- Only the last Done can be changed this way. An earlier one is changed from the item's log or History.
- Two events more in the log when the time is changed.
