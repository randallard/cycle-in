# 2026-12-13 (9): a removed entry stays in the log

Ryan, on ADR-0029's first draft: *"Oh the removed entry should show in the log right?"* The draft had
Remove write an `event-retracted`, so the entry vanished from every list.

Revised ADR-0029 (still **Proposed**): a removed entry stays in the item's log, struck through and
muted, with **Put back**; it counts in no sum and History's list leaves it out.

Reading `liveEvents` showed this also has to change *how* Remove works, not only how it looks: a
retraction can't be taken back. `liveEvents` drops every retracted target and every retraction, so
retracting a retraction restores nothing. So Remove becomes a `log-corrected` with `removed: true`,
and Put back is one with `removed: false`. T3's Undo a Done still retracts, since it undoes whole
events just written and is never itself undone. T2 and T3 in `stories.md` now say so.

## Next
1. Ryan accepts ADR-0029 as revised, and T3's shape.
2. Build T3, then T2.
