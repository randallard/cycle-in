# 2026-12-13 (8): T1 merged; T2 and T3 proposed

T1 merged as #78 after Ryan reviewed it from screenshots on a private review page, which added an
"other…" check at his request. That check found the minutes box squeezed into the strip card too,
so the wrap rule now covers inline boxes. He kept ADR-0028's decisions as they were (*"That's all
good"*).

Ryan then asked: *"wondering if we have a way to update entries like if a three hour entry we want
to change to 1 hour"*. The answer, from the code: not in the app. The core has `log-corrected` (a
patch over an entry, minutes and date included) and `event-retracted`, but no screen sends either.
He said yes to a story, and raised a second idea: a quiet confirmation after Done, with an Undo that
brings the item back.

**Written (docs only, nothing built):**
- **T2, Fix a logged entry:** edit (writes one `log-corrected`) and remove (an `event-retracted`)
  from the item's log list. Its open question is in
  [ADR-0029](../adr/0029-a-corrected-entry-shows-its-old-value-in-the-items-log.md), **Proposed**:
  the item's log shows `1h00 (was 3h00)`; sums and History's list show the current value only.
- **T3, Undo a Done:** an Undo button on the existing status line, not a new toast. It retracts the
  `item-done` and T1's `via: "done"` log, and nothing else. Checked first that this is a full undo:
  `reduce`, `deriveVisits` and `sinceStartMinutes` all read `liveEvents`, so retracted events drop out
  of items, rollups, visits and "since Start" alike. Proposed order: T3 before T2, since T2's
  Remove reuses its Undo.
- T1's story now says Done 2026-12-13, #78, and its "Taking it back" line notes that the app has no
  control for it until T2.

## Next
1. Ryan accepts or changes ADR-0029 (the trail), and confirms T3's shape: status-line Undo, no timer.
2. Build T3, then T2, each on its own branch and PR, with his check before commit.
3. The tenx session adds the T1 line to `PROGRESS.md`.
