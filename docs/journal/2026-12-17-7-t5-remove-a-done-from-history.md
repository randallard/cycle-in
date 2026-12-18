# 2026-12-17 (7): T5, remove a Done from History

The first item of the queue from Ryan's UAT run (finding 13), built one at a time for him to review
on his phone before the next starts. The two earlier reviews (cycle-in-site's
`site-defaults-from-repo` with cycle-in's `o11-edit-check-edit`, and `e2e-pixel-profile`) are
parked: Ryan couldn't do them now (*"i can't do those that are waiting"*). Branch
`history-remove-done`, worktree `../cycle-in-wt-h13`.

**What.** The Entries panel's header has a gear (⚙) with a menu holding **Remove a Done…**; choosing
it shows **Remove…** on each Done's row, and a line with **Finished**. Remove… asks in the row:
*Remove this Done?* **Remove** / **Keep**. The first build put Remove… on every Done all the time;
Ryan, reviewing on his phone, wanted it behind a gear (*"I don't know about a remove button at all
times maybe a gear at the right top corner of the entries panel that brings up a menu with a
selection to choose that then makes the remove buttons appear"*). Remove retracts exactly what that Done wrote, its `item-done` and its own
`via: "done"` log, as ADR-0030's Undo does, at any time after
([ADR-0047](../adr/0047-a-done-can-be-removed-from-history-after-the-fact.md), Accepted;
supersedes in part ADR-0030's "only the latest Done can be undone"). Story T5.

**How.** `ItemChange`'s done kind now carries `logEventId`, the event id of its own log, beside
`entryId`; `doneEventIds(row)` gives the ids to retract and `undoDone` turns them into
retractions. History's item rows carry their `eventId`; the confirm state is `ui.removeDoneAsk`,
passed to the model as `confirmRemove`; the gear's `ui.histMenu` and `ui.histRemoving` become
`menuOpen` and `removing`, and a route change clears all three. The gear follows the Done split
button's disclosure pattern (`aria-expanded`), not an ARIA menu. The button sits in the "what" cell, which stays on screen at
phone width (the time column doesn't, finding 12).

**Checked locally:** types, lint, casts, 314 unit (a new property: removing any one Done among
several folds to the same rows, log entries and live events as never pressing it), 132 e2e (a
double-tapped Done removed from History: no Remove… until the gear's Remove a Done…, axe clean with
the menu open, Keep leaves it, Remove takes it, Finished hides the buttons, the first keeps its 5m
across a reload).

**Quick starts:** none walk History or Done.

**Then:** Ryan wanted the gear in a transparent button on the same row as "Entries", at the right.
It's placed absolutely at the header's top right, so the segmented control and the count wrap
below as before; space is reserved for it only from 480px wide, where the controls could otherwise
run under it (below that they wrap to their own row anyway). 132 e2e still pass.

**Accepted.** Ryan, after the gear review: *"That's good - commit and pr"*. ADR-0047 Accepted;
ADR-0030 Superseded by it in part. PR from `history-remove-done` with auto-merge. Next on the queue:
the History filter's dropdown runs off the right edge on his phone (found in the same review), then
item 2, the focus page keeps today's done items.
