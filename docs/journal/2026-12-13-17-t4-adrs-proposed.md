# 2026-12-13 (17): T2 merged; T4's ADRs proposed

T2 merged as #83 after Ryan checked it from screenshots. He asked for a change before counting it:
*"I'd like the text of the item to be struck through as well as dimmed"* (removed rows, now in
both lists). Then he asked to let the tenx session know about the PROGRESS lines, and to *"start the
t4 adr"*.

**PROGRESS:** I messaged the only listed cycle-in peer session ("Cycle-in StockSnap background
downloads", over Remote Control) with the lines T1 (#78), T3 (#82) and T2 (#83) need. I asked it to
tell Ryan if it isn't the session that owns `PROGRESS.md`. Delivery over Remote Control isn't
confirmed.

**T4's open points, as two Proposed ADRs** (one decision each):
- [ADR-0033](../adr/0033-the-master-log-lists-item-events-from-the-live-event-log.md): item rows
  come from `liveEvents`, so an undone Done leaves no row.
  - Listed kinds: added, renamed, moved, cadence changed, done, archived, unarchived, held,
    released.
  - Left out: Starts of both kinds, impressions, dismissals, bumps, loop and step events.
  - A Done and its own log are one row: "done · 5m", shaped by the log's corrections.
- [ADR-0034](../adr/0034-the-master-log-shows-each-item-change-as-its-own-row.md): no collapsing;
  each change is its own row.

Two things the story didn't settle and ADR-0033 does, for Ryan to see: explicit Starts and
branching-video step advances are left out of the master log (Starts are visits, on the item's
page).

**Numbering:** first proposed as ADR-0031/0032 and journal (13). The tenx session's M1 branch
(`m-what-moves-me`, a photo behind the app) already holds ADR-0031/0032 and journals (13) to (16),
so T4 takes ADR-0033/0034 and this entry is (17).

## Next
1. Ryan accepts or changes ADR-0033 and ADR-0034.
2. Build T4 on its own branch, with his check before commit.
