# 2026-12-13 (7): T1 built, a Done logs time

Ryan, after the handoff: *"Do 3 then 1"*. Step 3 was the fresh-session check: `main` was current at
`d102b35`. B2 (#74) isn't merged: the tenx session merged `main` into `b2-efforts` up to #76, its
checks pass, and it isn't conflicting any more. Step 1 was T1, starting with its ADR.

**Decision:** [ADR-0028](../adr/0028-a-done-logs-time-five-minutes-unless-chosen-or-already-logged.md).
It takes the story's three proposals as they were:
- **Double counting:** a plain Done logs nothing more when the item already has minutes that day.
  It's checked against the day, not the visit, because a log already closes its visit.
- **A forgotten Start:** "since Start" is offered only up to 3 hours (`sinceStartCapMinutes`).
- **One event or two:** two, `item-done` then a `time-logged` with `via: "done"`, so older copies
  count the minutes too.

A fourth point came up while building it. Visits (ADR-0022) count every log as a visit, so a Done's
own log would have shown as a second visit. `deriveVisits` now skips logs with `via: "done"`.
**Ryan can overrule any of these before merge.**

**Built:**
- `core/donetime.ts`:
  - `minutesLogged` and `plainDoneMinutes`;
  - `sinceStartMinutes`, which counts from the last explicit Start (not one recorded by opening the
    page) with no Done or log after it, the same day, up to the cap;
  - `doneChoices`, the menu's order; and the limits `DONE_AMOUNTS` and `MAX_DONE_MINUTES`.
- `core/config.ts`: `doneMinutes: 5`, `sinceStartCapMinutes: 180`.
- `core/events.ts`: `time-logged` gains optional `via: "done"`. `core/visits.ts` skips those.
- `ui/app.ts`:
  - Done is now a split button, `Done ▾`, everywhere Done appears: the top strip, the category
    panels and the item page.
  - The caret's label is "Choose how long <item> took", which doesn't contain "Done", so
    `getByRole("button", { name: "Done" })` still finds one button.
  - The menu is a group of buttons: since Start · 25m (when there's an open Start), 5m to 1h00, no
    time, and other…, which opens a minutes box.
  - `markDone` dispatches both events.
  - The status line says what happened: "done · 5m to home", "done · 20m already logged today", or
    "done, no time logged".
- `ui/style.css`:
  - the split button's joined corners;
  - **a strip card wraps while a menu or inline box is open** (Done ▾, other…, ⋯, Log time…), so it gets its own row. Before this, the Done
    menu (and the ⋯ menu too) squeezed into the card's one row and crushed the item's name. The first
    Chrome screenshot showed it.
- `core/donetime.test.ts`: 9 examples and 3 fast-check properties:
  - a plain Done is the default exactly when nothing is logged that day;
  - "since Start", when offered, is between 1 and the cap;
  - visits are the same with or without a Done's logs.

  There's also a check that a Done's 5 minutes reach the category rollup.
- `e2e/done-time.e2e.ts`, in light and dark:
  - a plain Done, 30m from the menu, no time, and other… after a Start, where the menu shows
    "since Start · 1m";
  - one visit for a Start then Done;
  - a plain Done after Log time… adds nothing, with axe on the open menu.

**Gates:** lint 0, `tsc` 0, 193 unit tests (12 new), 38 e2e (4 new), casts, build, docs-hygiene.

**Checked in Chrome** (preview build on `localhost:4180`, on the B3 test board):
- the menu, which wrapped badly in a strip card at first and was fixed;
- Pay the plumber, done with 30m from the menu: home went to 30m today, week and month, and the
  balance bar moved;
- Water the plants with a plain Done: "done · 5m to home", and home went to 35m.
- Renew licence with other… 25: the box opened squeezed as well, so the wrap rule now covers inline boxes too. After that, "done · 25m to home", and home went to 1h00. The box does not take focus when it opens, the same as Log time… today; that is a possible follow-up.

Screenshots were given to Ryan.

**Not committed yet:** T1 changes every Done on the board, so it waits for Ryan's check.

## Next
1. Ryan checks T1, and confirms or overrules ADR-0028's three settled points.
2. Commit, PR, auto-merge, and mark T1 Done in `stories.md`.
3. Then B1, a not-started stage, toward B5.
