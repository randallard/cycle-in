# ADR-0062: A weekly item can have days
- Status: Accepted
- Date: 2026-12-22
- Deciders: Ryan (story B6, "Both kinds", from a menu, 2026-12-22); drafted by Claude; accepted by Ryan 2026-12-22

## Context
ADR-0003 makes a weekly item due from the start of the calendar week until it's done. Setting up a list for a
house sitter, Ryan's plants are watered on *Saturday or Sunday*. A weekly item shows them from Monday, and
done on Tuesday they're gone by Saturday. Other things happen on set days: the bins out on Wednesday, a class
on Monday and Thursday.

## Decision
**A weekly item can have days, meaning any one of them or every one of them.**

- **Any one of them** (*Sat or Sun*): it shows on each of its days until it's done on one of them that week.
- **Every one of them** (*Mon, Wed and Fri*): it's due on each of its days by itself.
- **On other days it isn't on the board.** A day that's missed isn't carried over: it waits for the next.
- **A Done on another day is kept, but doesn't count for its days.** Plants watered on Tuesday still show on
  Saturday.
- **With no days, weekly is as it was.** The week still starts on Monday.
- A weekly item with days can have a time too, as a daily one can.

## Alternatives considered
- **Only one kind:** *any* doesn't fit a class twice a week, and *every* doesn't fit *Saturday or Sunday*.
- **Carrying a missed day over:** safer for bins, wrong for a class. An item that must not be missed can have
  every day it could be done on.
- **Writing the days in the name:** what the list does now, and the board ignores it.

## Consequences
- A missed day goes quietly. History shows what was done, not what wasn't.
- *Any* counts within one calendar week, so *Sunday or Monday* is two chances in different weeks, and shows on
  both. The form says so for days that straddle the week.
- An older cycle-in, or another device not yet updated, reads it as plain weekly.
- The days go with an item that's shared or handed over, as how often already does.
