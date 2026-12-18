# 2026-12-18 (1): T7's review: the time once, where a move went, and no Export events

Ryan started reviewing T7 on his phone and asked for more kinds of entries to look at. A sample
bundle covering every row kind, run through the real History code, showed two faults (UAT findings
24 and 25). He also asked how Export events differs from Back up (finding 23): the contents are the
same. His answer: *"drop export - fix repeated time and moved rows"*. All on `history-what-happened`,
with T7, not committed yet.

- **The time once.** Time logged and bare Check-in rows gave the clock time under When and again
  beside the name, even for an entry logged for an earlier day, where When leaves it out on purpose.
  It's now only under When, as a range when the entry closed a visit that began the same day (C5).
  The item page's own log is unchanged.
- **Moved.** `itemHistory` took a row's category before applying the move, so "from repairs" sat
  beside "repairs". It now takes the category after it. History's category filter lists a move under
  both categories.
- **No Export events**, on the board or in History. Back up is the one way out; Import still
  reads files that Export events made.
  The QuickStart's last step (O7) and the other-device steps (O10) already made a Back up, so they
  didn't change. The empty board now says "import a backup from another device".
- **Import backup…**, not Import bundle…, to go with Back up (Ryan: yes), on the board, in History
  and in the other-device steps (O10). It takes a photos backup too, as before.

**A bug from #115, fixed here** (UAT finding 26). `fix-entry.e2e.ts` failed in both colour schemes on
a busier run: "nothing changed" after typing 60. The end of the "Done ✓" tick called `render()`
1.5 s after a Done, which replaced the open form. It now changes only the button's words.
`done-time.e2e.ts` types into a check-in across the tick's end.

**Also noted:** finding 22. In the QuickStart, Cello as the skill and then Practice as the task gave
two unrelated categories. It joins finding 5's story (queue item 5): offer the skill just named first.

**Checked locally:** types, lint, casts, 322 unit (6 new, in `src/ui/history.test.ts`), 140 e2e.

**Quick starts:** none walk History or used Export events. **Next:** Ryan finishes T7's review on his
phone; then commit and PR; then queue item 5 (story and ADR first).

**Later the same day:** Ryan settled the shape of queue item 5: ask for the category, let Skip assign
it later, and never name one after the task; "General" or none, whichever is easier. General is: it's
an ordinary name, so the core doesn't change. Nothing in the app can change an item's category today,
so that's part of it. Story O14 and ADR-0048, both Proposed. Then the flow: a skill is a category, and
the QuickStart asks what you do for it, before asking about anything else and what that's part of.

**A name said once** (Ryan: *"when the skill and item are identical it should only show once in history
or whatever"*). `sameName` in `format.ts`, used by History, the board's strip, the item page and the
QuickStart's review list. On a phone History puts the category's colour beside the name; on a computer
the Category column keeps only the colour. A Moved row still names the category.
