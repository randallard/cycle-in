# 2026-12-13 (10): History is the master log

Ryan, on ADR-0029's second draft: *"Is there a master log? That's what i was thinking of where the
item removal should appear - is there a way to get to the items log itself once it's removed?"*

From the code:
- **History's Entries list is the master log** for time. But it shows only the 15 most recent entries
  in the period (`history.ts`, `slice(0, 15)`), and its item names aren't links.
- **An archived item's page still works** (`#item/<id>` shows its log, an "archived" chip and
  Unarchive), and so does a finished one-off's. Nothing links to them: the board hides them and
  History doesn't link.

Ryan said yes to the three proposed changes and *"plus item events"*:
- **ADR-0029 revised again (still Proposed):** the trail and removed rows (struck through, with Put
  back) show in History's list as well as the item's log. Only sums use current values.
- **T2** now also links every item name in History to its page, and adds "show all in this period".
- **T4, new: the master log shows what happened to items.** Done, archived, renamed and the rest get
  rows in History with a filter (Everything / Time only / Item changes). A Done that logged time is
  one row. Two points are left for its ADR: whether an undone Done leaves a row, and whether a quick
  run of changes collapses.

## Next
Build order, each on its own branch and PR, with Ryan's check before commit:
1. **T3, Undo a Done:** small, and T2's Remove reuses its Undo.
2. **T2, Fix a logged entry:** edit and remove; the trail in both lists; History's links and "show
   all". ADR-0029 needs accepting first.
3. **T4, Item events in the master log:** its ADR first.
