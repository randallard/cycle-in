# ADR-0027: A dated one-off comes to the top its own number of days ahead (three by default), and is marked overdue after
- Status: Accepted
- Date: 2026-12-13
- Deciders: Ryan (story B3, picked 2026-12-13; *"We need to allow people to set their own timeframe
  for when an individual item comes to the top"*); the default of three days proposed by Claude

## Context
Story B3 ([stories](../stories.md)) asks that a one-off with a due date *"rises to the top as the
date nears and stands out once it's overdue"*, and that the board orders due items by date, ahead
of cadence suggestions. How soon "nearing" is depends on the thing: a library book wants a day or
two, a passport renewal wants weeks. The board (`selectOptions`, ADR-0003) fills its slots in a fixed
precedence: held, bumped for today, timed items whose time has passed (orange), untimed due items
balanced across categories, then early backfill. An undated one-off is in the untimed pool until
it's done.

## Decision
- **Each dated one-off can say how many days ahead it comes to the top:** `cadence.leadDays`, a
  whole number from 0 (only on the day) to 365. It sits beside `due` on the cadence (ADR-0026), so
  it's written and changed by the same events. `leadDays(cadence)` in `core/cadence.ts` is its one
  reader, and only counts it alongside a due date. The add form and Change cadence have a "days
  before" input next to the due date.
- **Without its own lead time, an item uses `dueSoonDays` in `core/config.ts`, default 3.** A fork
  can change the default.
- **Precedence becomes:** held → bumped → **overdue** (due date passed) → **due soon** (due today or
  within its lead time) → timed and passed → untimed due → early. Overdue and due-soon items are
  ordered by due date, earliest first, then by id, so the order is stable. They're ahead of the
  category balancing, since a date is a harder constraint than an even spread. On the board they
  go in the strip across the top, not in their category's panel.
- **Before its lead time**, a dated one-off is an ordinary one-off: it's in the untimed pool, as it
  is today, labelled with its date.
- **Overdue shows the way a passed time does today:** the card is orange, with "overdue since
  <date>". Due-soon cards say "due today", "due tomorrow" or "due <date>". Done clears it, as it does
  any one-off.
- The rule lives in `core/due.ts` (`dueStatus`), and `selectOptions` reads it. Property tests cover it:
  every overdue entry comes before every due-soon entry, both come before any cadence suggestion,
  each item's place follows its own lead time or else the default, and a done or archived one-off
  never shows.

## Consequences
- Several dated one-offs can fill the board's slots. That's intended, since they're the urgent ones,
  and held and bumped items still come first. A long lead time on many items would crowd the strip;
  the person setting it can shorten it.
- The lead time is per item and changeable at any time, through a cadence change, so the history
  shows when it changed.
- Reminders for due items are B4, on ADR-0005's mechanism, and aren't part of this.
