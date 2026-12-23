# ADR-0071: An item's page logs time and notes with one form
- Status: Accepted
- Date: 2026-12-23
- Deciders: Ryan (design pass on the item's page, 2026-12-23: chose "One form" over keeping both and
  tidying each); proposed by Claude

## Context
An item's page had two forms that both wrote a `time-logged` entry for the item. **Log time…**, in the
row of buttons, asked for minutes (required), a note and tags. **Add check-in…**, in the log panel's
header, asked for a link, a note and minutes (all optional), with an all-caps hint that read *attaches
to this item · a link, a note, both or neither*. Someone new had to guess which to use, and the two
named the same thing differently.

## Decision
- **On an item's page, Log time… opens one form.** It asks *How many minutes?*, *A note* and *A link*,
  with *Tags* under More. Any of them, or none, saves one entry; with none it's a bare check-in, as
  before (story C4). A link still has to be a web address (ADR-0017).
- **It keeps what the check-in form did:** it goes with the looping or current step (ADR-0004), and
  on a shared item it says that the note and minutes go to the others too (ADR-0059).
- **Add check-in… is gone** from the log panel. The panel is called *Time and notes*.
- The status line says *logged 5m to Feed the cat*, or *saved to Feed the cat's log* when no minutes
  were given.
- The board's ⋯ Log time… and a category's Log time… are unchanged.

## Alternatives considered
- **Keep both and tidy each** (plain labels, sentence-case hints). Less change, but the page still
  offers two ways to do one thing.

## Consequences
- On an item's page, time can be logged without minutes (a note alone), and a check-in can carry tags.
- e2e tests that chose Add check-in… and Save check-in now choose Log time… and Save.
