# 2026-12-13 (5): B3, due dates on one-off items

Ryan picked B3 as 7561's next story, after D5 (#72) and C5 (#73) merged. B2 is still with the tenx
session, uncommitted, so this entry leaves PROGRESS and `stories.md` to it. These ADRs are 0026 and
0027, because B2's is 0025. Both add a row after 0024 in `docs/adr/README.md`, which is the one place
the two branches will meet: a trivial conflict when one rebases on the other.

**Decisions:**
- [ADR-0026](../adr/0026-a-due-date-is-part-of-a-one-off-cadence.md): the due date is `cadence.due` on a
  one-off, written by `item-added` and `cadence-changed`. There's no new event kind. `dueDate` is its
  one reader, and ignores it on any other kind or when it isn't a real day.
- [ADR-0027](../adr/0027-a-dated-one-off-comes-to-the-top-its-own-number-of-days-ahead.md): a dated
  one-off comes to the top its own number of days ahead (`cadence.leadDays`, 0 to 365), or
  `dueSoonDays` (3) when it doesn't say. Overdue items come first, then due-soon ones, each earliest
  date first, then the rest as before.
- **The per-item lead time is Ryan's** (2026-12-13, at the first look): *"We need to allow people to
  set their own timeframe for when an individual item comes to the top"*. The first draft had one
  fixed window, so ADR-0027 was rewritten before it merged.

**Built:**
- `core/time.ts`: `isDayKey` and `daysBetween`.
- `core/cadence.ts`: `dueDate`, `leadDays` and `cadenceFrom`. `cadenceFrom` holds the forms' rules:
  - blank is no date, or the default lead time;
  - a date on a repeating item, or a day that doesn't exist, is refused;
  - a lead time without a date, or one that isn't a whole number from 0 to 365, is refused.
- `core/due.ts`: `dueStatus`, which returns none, later, soon or overdue, with the days.
- `core/config.ts`: `dueSoonDays: 3`, the default lead time.
- `core/select.ts`: two new tiers, `overdue` and `due-soon`, after bumped and before timed items. An
  overdue entry is orange.
- The board's top strip now holds overdue and due-soon items, as well as held and timed ones, so
  they're at the top, not in their category panel.
  - An overdue card is orange, with "overdue since Dec 11".
  - A due-soon card says "due today", "due tomorrow" or "due <date>".
  - A dated one-off further out reads "one-off · due Jan 2" in its panel.
- The add form and Change cadence have a "due (one-off)" date input and a "days before" number input.
  The placeholder shows the default, 3. Change cadence shows the current values, so changing the
  cadence doesn't drop them. An item with its own lead time reads "one-off · due Jan 2, on top 14 days
  ahead".
- `core/due.test.ts`: 9 examples and 4 fast-check properties:
  - `daysBetween` counts whole days across DST;
  - whatever `cadenceFrom` accepts, `dueDate` reads back;
  - the board puts overdue before due-soon before the rest, each by date;
  - done and archived items never show, and each dated one-off gets the reason its date and its own
    lead time (or the default) imply.
- `e2e/due.e2e.ts`: five items added through the form, one due in 10 days that asks for 14 days ahead, the strip's order and labels, a due date
  refused on a daily item, and Done clearing it, with axe, in light and dark.

**Gates:** lint 0, `tsc` 0, 181 unit tests (13 new), 34 e2e (2 new), casts, build, docs-hygiene.

**Checked in Chrome**, before the per-item lead time (a preview build on `localhost:4180`, seeded with
four one-offs and three daily items). The strip read: Return library books (orange, overdue since Dec 11), Call the dentist (due
today), Pay the plumber (due tomorrow), then Stretch (its time went by). Renew licence, 20 days out,
stayed in the home panel as "one-off · due Jan 2".

**Checked again after the per-item lead time:** on the same board, Change cadence on Renew licence
showed its due date and a "days before" input with 3 as the placeholder. Setting 30 moved it from the
home panel into the top strip, after the three earlier-due items. The status line read "now one-off ·
due Jan 2, on top 30 days ahead".

**Ryan's call:** he reviewed the screenshots and counted the Chrome checks as his local check, so B3 goes in as a PR with auto-merge.

## Next
1. Merge the B3 PR. Rebase on B2 if it merges first: the ADR index row is the expected
   conflict.
2. The B2 session adds the PROGRESS line for B3.
3. T1 (Done logs time), written up as a story at Ryan's request, is next to build.
4. With B3 in, B1 (a not-started stage) is the other half of B5, which moves Ryan's backlog over.
