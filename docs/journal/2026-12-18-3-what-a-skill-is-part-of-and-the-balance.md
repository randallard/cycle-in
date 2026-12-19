# 2026-12-18 (3): what a skill is part of, and a balance that agrees with the panels

Ryan used O14 on his phone (Ukulele as a skill, under Music) and sent a backup: *"starting ukulele i
didn't get the option to put it under music"*, and *"music didn't get the time i put in for ukulele"*.
The backup showed the arrangement saved and the 5m logged to Ukulele. UAT findings 28 to 31, on
`o14-under-what`; O14 itself merged as #125.

- **28, the QuickStart asks what a skill is part of** (`skill-of`), writing B2's `category-placed`,
  which ADR-0041 already allows. Skip leaves it on its own, not in General: a skill is a category. The
  shell says when the category is already in use (`inUse`), and then it isn't asked.
- **29, Today's balance has one share per top-level category** (`byTopLevel`), using the rolled-up
  minutes the panels already use (ADR-0025). What's under it is listed below it. The board's
  selection still weighs each category by its own minutes, as ADR-0025 says.
- **30, each top card starts with its sub-category,** or its category when it has none.
- **31,** links in a panel's "Includes…" and "under…" take the text's colour.

The new e2e's axe check, on a board with a missed and an early item, found two older light-mode
contrast failures: the overdue orange (4.32:1, now #9a4508) and the faded "early" chip (3.95:1, no
longer faded).

**Checked locally:** types, lint, casts, 333 unit, 146 e2e (one empty style rule
removed after the e2e run; it builds).

**Next:** Ryan tries it, then commit and PR; then queue item 6, W10.
