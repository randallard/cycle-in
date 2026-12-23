# 2026-12-22 (40): design pass on History; Fix entries

Ryan asked two sessions to go through the stories one at a time with the design skill, making each easy to
get right and good to look at. The split (agreed with the tenx session): waed-7561 takes History and fixing
an entry (C3, C5, T2, T4, T5, T7, T8), then the item page and its ⋯ menu (C2, C4, S4); tenx takes Add item
with How often, then the QuickStart. Journals 40–59 and ADRs 0070–0079 are this session's.

**How it was looked at.** Claude in Chrome wasn't connected on 7561, so headless Chromium through the repo's
Playwright: made-up items, 390 px and 1280 px, light and dark, with a photo and without
(scratchpad script, not committed).

**Found, walking it as someone new:**
1. Nothing in History says an entry can be fixed. A time is fixed by guessing that the name opens the
   item's page, then using its log's *edit*.
2. Taking something back worked two ways in two places: a time through the item page's edit box, a Done
   through ⚙ → Remove a Done… → Remove… → Remove.
3. On a phone, Entries was about 2,000 px down, under three full-width tiles, the chart, By category and a
   By tag panel that only said there were no tags.
4. The Remove confirm crammed "Remove this Done? Remove Keep" onto the name's line, and Keep wrapped.
5. The edit box put Remove between Save and Cancel, in the same style; the item's log wrote `2026-12-22`
   where History writes `Dec 22`.
6. Smaller, not done here: "(no sub-category)" repeats each category's total; the ⚙ renders as a colour
   emoji in headless Chromium; the footer's "what balance weighs; tags are extra lenses" is jargon;
   heading case is mixed ("logged time & check-ins", "visits", but "Entries").

**Ryan chose** Edit… on each row and a compact phone top. Shown that ADR-0047 keeps the rows clean
(*"I don't know about a remove button at all times"*), he chose the gear turning on **Fix entries**
([ADR-0070](../adr/0070-the-entries-gear-turns-on-fix-entries.md); Ryan accepted it 2026-12-23,
and ADR-0047 is superseded in part).

**Built** on `design-history` (worktree `~/Development/cycle-in-wt-design-history`, from `449d3ed`):
- The gear's Remove a Done… is **Fix entries…**: Edit… on every time and Done row until Finished, on any of
  the three lists (it no longer switches to Item changes).
- **One edit box** (`.entry-edit`), in History under its row and in the item's log: Minutes and Day, Save
  (primary) and Cancel, and the removing action on its own line below. A time row's is *Remove entry*. A
  Done's has Minutes when it logged time, no Day, and *Remove this Done…*, which asks in the box
  (*Remove this Done and its 1h00?* Remove / Keep, focus on Keep).
- The item's log reads `Dec 22`, and its button reads *Edit…*.
- On a phone the three tiles share one row; By tag is one line when there are no tags.
- History says **How often changed** for a cadence change (Ryan's words, through the tenx session:
  "cadence" becomes "how often" where people see it).
- CSS is one block after the History rules in `style.css`, scoped to `.history` and `.entry-edit`.
- e2e: the T5 test walks Fix entries; a new test edits a time from History. 417 unit and 399 e2e
  (light, dark, pixel) pass.

A screenshot quirk, not a bug: a full-page screenshot resizes the window, the chart redraws 120 ms
later, and a click in that window misses. The script waits after each shot.

Ryan passed it on his phone (preview through `tailscale serve` on :10000) and approved the commit
and PR. Main (Add item, #172) was merged in before the PR, which brought `cadenceLabel` →
`oftenText`.

**Next:** this session does the item's page and its ⋯ menu (C2, C4, S4); tenx does the board
(itemRow, the strip, verbsFor's layout). Tell tenx before changing which buttons are in the ⋯ menu
or their order.
