# ADR-0047: A Done can be removed from History after the fact, with a step to confirm
- Status: Superseded by [ADR-0070](0070-the-entries-gear-turns-on-fix-entries.md) in part: what the gear offers (Fix entries…, which edits as well as removes) and where Remove…/its confirm sit (inside the entry's edit box); the rest stands
- Date: 2026-12-17
- Deciders: Ryan (UAT on his phone, 2026-12-17: a second, accidental Done on "Take Beatrice around
  the property" stayed in History with no way to take it back; finding 13, built as the first item
  of the queue: *"let's try building 1 from easiest"*); proposed by Claude; accepted by Ryan after reviewing the
  build on his phone: *"That's good - commit and pr"*
- Supersedes: [ADR-0030](0030-undo-a-done-retracts-what-it-wrote-from-the-status-line.md)'s
  consequence "Only the latest Done can be undone" only; the rest of ADR-0030 stands

## Context
ADR-0030 gives a Done an Undo on the status line, shown only while that line still carries the
Done's message. Ryan double-tapped Done on his phone because the status line was off screen; by the
time he found the extra Done in History, its Undo was long gone. ADR-0030 sends an older Done to T2:
its minutes can be corrected, but the Done itself can't be taken back, so the extra row stays.

## Decision
- **Remove is behind a gear, not on every row.** The Entries panel has a gear (⚙) on the same row
  as its title, at the right, in a transparent button (Ryan: *"I want the gear in a transparent
  button aligned right on the same row as 'Entries'"*); it opens a small menu with **Remove a Done…**. Choosing it shows **Remove…** on each Done's
  row, beside what happened, and a line with **Finished** to put the rows back. Leaving History
  ends it too. (Ryan, reviewing on his phone: *"I don't know about a remove button at all times
  maybe a gear at the right top corner of the entries panel that brings up a menu"*.) If the panel
  shows Time only, choosing it switches to Item changes, where the Dones are.
- **Remove… asks first**, in the row itself: *Remove this Done?* with **Remove** and **Keep**. No
  dialog.
- **Remove retracts exactly what that Done wrote**, as ADR-0030's Undo does: its `item-done` and its
  own `via: "done"` log when it had one (`doneEventIds` in `core/itemlog.ts`, then `undoDone`). A
  Start before it, or a log made separately, is untouched.
- **It's final.** A retraction isn't put back (ADR-0030: a slip, not history); the confirm step is
  the guard. The status line says what went: *removed "…" done on Dec 17 · 5m taken back from farm*.
- Only Dones get Remove in History. Other item changes are undone by doing the opposite (rename,
  move, change cadence, unarchive, release); time entries keep T2's Remove and Put back.

## Alternatives considered
- **A correction instead of a retraction,** so a removed Done could be put back like a time entry
  (ADR-0029). It would show struck through and count as nothing; but a slip isn't history worth
  keeping on screen, and ADR-0030 already chose retraction for the same slip.
- **No confirm step.** One tap fewer, but final and next to a tap target that opens the item.
- **Remove… on every Done, always** (the first build). Simple, but it clutters a list read far more
  often than corrected, and puts a final action under every thumb.
- **Undo for longer** (keeping the status-line Undo across messages). Still lost on a reload, and
  doesn't reach yesterday's Done.

## Consequences
- Removing any Done folds to the same items, sums, visits and History as never pressing it; a
  property test holds that for any one Done among several.
- A removed Done stays in the event log with its retractions, as an undone one does.
- On a phone the button sits in the "what" cell, which is always on screen, not the time column.
- The gear menu is the place for History's other less common actions later; today it holds one.
